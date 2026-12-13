import fs from 'fs';
import path from 'path';
import Lead from '../models/Lead.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import Ticket from '../models/Ticket.js';
import Activity from '../models/Activity.js';
import Document from '../models/Document.js';
import Notification from '../models/Notification.js';
import Announcement from '../models/Announcement.js';
import Customer from '../models/Customer.js';
import CustomerAccount from '../models/CustomerAccount.js';
import User from '../models/User.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';
import { buildNexoraEmailHtml, sendEmail } from '../services/emailService.js';

function emitSync(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

// 1. CUSTOMER OVERVIEW DASHBOARD
export async function getCustomerDashboard(req, res, next) {
  try {
    const cid = req.customer._id;
    const crmCustId = req.customer.customerRecordId;

    const dealScope = crmCustId
      ? {
          $or: [{ customerAccountId: cid }, { customerId: crmCustId }],
          visibleToCustomer: { $ne: false },
        }
      : { customerAccountId: cid, visibleToCustomer: { $ne: false } };

    const [
      enquiries,
      deals,
      appointments,
      tickets,
      recentActivities,
      latestNotifications,
    ] = await Promise.all([
      Lead.find({ submittedByCustomer: cid }).sort({ createdAt: -1 }),
      Deal.find(dealScope).sort({ updatedAt: -1 }),
      Task.find({ customerAccountId: cid, type: 'Appointment' }).sort({
        dueDate: 1,
        dueTime: 1,
      }),
      Ticket.find({ customerAccountId: cid }).sort({ createdAt: -1 }),
      Activity.find({
        customerAccountId: cid,
        visibleToCustomer: { $ne: false },
      })
        .sort({ createdAt: -1 })
        .limit(6),
      Notification.find({
        recipientType: 'customer',
        recipientCustomerId: cid,
      })
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const activeEnquiries = enquiries.filter(
      (e) => !['Converted', 'Lost', 'Unqualified'].includes(e.status)
    ).length;

    const openDeals = deals.filter(
      (d) => !['Won', 'Lost'].includes(d.stage)
    ).length;

    const upcomingAppointments = appointments.filter(
      (a) => !['Completed', 'Cancelled'].includes(a.status)
    ).length;

    const openTickets = tickets.filter(
      (t) => !['Resolved', 'Closed'].includes(t.status)
    ).length;

    return res.json({
      stats: {
        totalEnquiries: enquiries.length,
        activeEnquiries,
        openDeals,
        upcomingAppointments,
        openTickets,
      },
      assignedSalesRep: req.customer.assignedSalesRep || null,
      recentActivities,
      latestNotifications,
    });
  } catch (err) {
    return next(err);
  }
}

// 2. MY PROFILE & ACCOUNT SETTINGS
export async function updateCustomerProfile(req, res, next) {
  try {
    const { name, phone, company, jobTitle, address, industry, notificationPrefs } =
      req.body;

    const account = await CustomerAccount.findById(req.customer._id);
    if (!account) {
      return res.status(404).json({ message: 'Customer account not found.' });
    }

    if (name !== undefined) account.name = name.trim();
    if (phone !== undefined) account.phone = phone.trim();
    if (company !== undefined) account.company = company.trim();
    if (jobTitle !== undefined) account.jobTitle = jobTitle.trim();
    if (address !== undefined) account.address = address.trim();
    if (industry !== undefined) account.industry = industry.trim();
    if (notificationPrefs) {
      account.notificationPrefs = {
        ...account.notificationPrefs?.toObject?.(),
        ...notificationPrefs,
      };
    }

    await account.save();

    if (account.customerRecordId) {
      await Customer.findByIdAndUpdate(account.customerRecordId, {
        name: account.name,
        phone: account.phone,
        company: account.company,
        address: account.address,
        industry: account.industry,
      });
    }

    const updated = await CustomerAccount.findById(account._id).populate(
      'assignedSalesRep',
      'name email phone jobTitle department'
    );

    return res.json({
      message: 'Profile updated successfully.',
      customer: {
        _id: updated._id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        company: updated.company,
        jobTitle: updated.jobTitle,
        address: updated.address,
        industry: updated.industry,
        role: 'customer',
        accountType: 'customer',
        assignedSalesRep: updated.assignedSalesRep,
        notificationPrefs: updated.notificationPrefs,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function changeCustomerPassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const account = await CustomerAccount.findById(req.customer._id).select(
      '+password'
    );
    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    const valid = await account.comparePassword(currentPassword);
    if (!valid) {
      return res
        .status(400)
        .json({ message: 'Current password is incorrect.' });
    }

    account.password = newPassword;
    await account.save();

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

// 3. MY ENQUIRIES (Linked directly to Internal Lead Management)
export async function getMyEnquiries(req, res, next) {
  try {
    const enquiries = await Lead.find({
      submittedByCustomer: req.customer._id,
    })
      .populate('assignedTo', 'name email phone jobTitle')
      .sort({ createdAt: -1 });

    return res.json({ enquiries });
  } catch (err) {
    return next(err);
  }
}

export async function createEnquiry(req, res, next) {
  try {
    const { subject, serviceInterest, expectedValue, priority, notes } =
      req.body;

    let assignedRepId = req.customer.assignedSalesRep?._id || null;
    if (!assignedRepId) {
      const rep = await User.findOne({
        role: 'sales_executive',
        status: 'Active',
      });
      assignedRepId = rep?._id || null;
    }

    const estVal = Number(expectedValue) || 0;
    const score = Math.min(
      98,
      55 +
        (priority === 'High' ? 18 : priority === 'Medium' ? 10 : 4) +
        (estVal >= 25000 ? 18 : 8)
    );

    const lead = await Lead.create({
      name: req.customer.name,
      email: req.customer.email,
      phone: req.customer.phone,
      company: req.customer.company,
      jobTitle: req.customer.jobTitle,
      enquirySubject: subject.trim(),
      serviceInterest: serviceInterest?.trim() || 'CRM Solution',
      source: 'Customer Portal',
      status: 'New',
      priority: priority || 'Medium',
      assignedTo: assignedRepId,
      submittedByCustomer: req.customer._id,
      expectedValue: estVal,
      score,
      notes: notes?.trim() || '',
    });

    await Activity.create({
      type: 'Enquiry',
      subject: `Enquiry Submitted: ${lead.enquirySubject}`,
      description:
        lead.notes || `Requested information about ${lead.serviceInterest}.`,
      relatedType: 'Lead',
      relatedId: String(lead._id),
      relatedName: req.customer.company,
      customerAccountId: req.customer._id,
      performedBy: req.customer.name,
      visibleToCustomer: true,
    });

    if (assignedRepId) {
      await Notification.create({
        recipientType: 'staff',
        recipientUserId: assignedRepId,
        category: 'Leads',
        title: 'New Customer Enquiry',
        message: `${req.customer.name} (${req.customer.company}) submitted enquiry: "${lead.enquirySubject}".`,
        link: '/leads',
      });
    }

    await Notification.create({
      recipientType: 'customer',
      recipientCustomerId: req.customer._id,
      category: 'Enquiries',
      title: 'Enquiry Received',
      message: `Your enquiry "${lead.enquirySubject}" has been routed to your sales representative.`,
      link: '/portal/enquiries',
    });

    const populated = await Lead.findById(lead._id).populate(
      'assignedTo',
      'name email phone jobTitle'
    );

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    sendEmail({
      to: req.customer.email,
      subject: `Enquiry Received: ${lead.enquirySubject}`,
      category: 'enquiry',
      html: buildNexoraEmailHtml({
        heading: 'Your Enquiry Has Been Received',
        badge: lead.status,
        bodyHtml: `
          <p>Hi ${req.customer.name},</p>
          <p>We received your enquiry regarding <strong>${lead.enquirySubject}</strong> (${lead.serviceInterest}).</p>
          <p>Assigned Representative: <strong>${populated.assignedTo?.name || 'Sales Team'}</strong>.</p>
        `,
        ctaLabel: 'Track Enquiry Progress',
        ctaUrl: `${clientUrl}/portal/enquiries`,
      }),
    }).catch(() => {});

    if (populated.assignedTo?.email) {
      sendEmail({
        to: populated.assignedTo.email,
        subject: `New Customer Enquiry: ${lead.enquirySubject} (${req.customer.company})`,
        category: 'enquiry',
        html: buildNexoraEmailHtml({
          heading: 'New Portal Enquiry Assigned to You',
          badge: lead.priority,
          bodyHtml: `
            <p>Hello ${populated.assignedTo.name},</p>
            <p>Customer <strong>${req.customer.name}</strong> (${req.customer.company}) submitted enquiry <strong>${lead.enquirySubject}</strong>.</p>
          `,
          ctaLabel: 'Open Leads Queue',
          ctaUrl: `${clientUrl}/leads`,
        }),
      }).catch(() => {});
    }

    emitSync(req, 'crm:sync', { type: 'lead.created', id: lead._id });
    return res.status(201).json({ enquiry: populated });
  } catch (err) {
    return next(err);
  }
}

// 4. MY DEALS (Authorized Deals & Proposal Updates)
export async function getMyDeals(req, res, next) {
  try {
    const scope = req.customer.customerRecordId
      ? {
          $or: [
            { customerAccountId: req.customer._id },
            { customerId: req.customer.customerRecordId },
          ],
          visibleToCustomer: { $ne: false },
        }
      : {
          customerAccountId: req.customer._id,
          visibleToCustomer: { $ne: false },
        };

    const deals = await Deal.find(scope)
      .select(
        'title company value stage probability expectedCloseDate proposalSummary wonLostReason assignedTo updatedAt createdAt'
      )
      .populate('assignedTo', 'name email phone jobTitle')
      .sort({ updatedAt: -1 });

    return res.json({ deals });
  } catch (err) {
    return next(err);
  }
}

// 5. MY APPOINTMENTS (Synced with Sales Executive Calendar / Tasks)
export async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Task.find({
      customerAccountId: req.customer._id,
      type: 'Appointment',
    })
      .populate('assignedTo', 'name email phone jobTitle')
      .sort({ dueDate: 1, dueTime: 1 });

    return res.json({ appointments });
  } catch (err) {
    return next(err);
  }
}

export async function bookAppointment(req, res, next) {
  try {
    const { title, dueDate, dueTime, durationMinutes, meetingType, notes } =
      req.body;

    let repId = req.customer.assignedSalesRep?._id || null;
    if (!repId) {
      const rep = await User.findOne({
        role: 'sales_executive',
        status: 'Active',
      });
      repId = rep?._id || null;
    }

    const appt = await Task.create({
      title: title.trim(),
      type: 'Appointment',
      dueDate,
      dueTime,
      durationMinutes: Number(durationMinutes) || 30,
      meetingType: meetingType || 'Video Call',
      meetingLink:
        meetingType === 'Video Call' || !meetingType
          ? `https://meet.nexoracrm.com/${req.customer.company
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .slice(0, 18)}`
          : '',
      priority: 'High',
      status: 'Pending',
      assignedTo: repId,
      customerAccountId: req.customer._id,
      relatedType: 'Customer',
      relatedName: `${req.customer.name} · ${req.customer.company}`,
      notes: notes?.trim() || '',
    });

    await Activity.create({
      type: 'Appointment',
      subject: `Appointment Requested: ${appt.title}`,
      description: `${appt.meetingType} booked for ${appt.dueDate} at ${appt.dueTime}.`,
      relatedType: 'Customer',
      relatedName: req.customer.company,
      customerAccountId: req.customer._id,
      performedBy: req.customer.name,
      visibleToCustomer: true,
    });

    if (repId) {
      await Notification.create({
        recipientType: 'staff',
        recipientUserId: repId,
        category: 'Tasks',
        title: 'New Customer Appointment Booked',
        message: `${req.customer.name} (${req.customer.company}) booked "${appt.title}" for ${appt.dueDate} at ${appt.dueTime}.`,
        link: '/followups',
      });
    }

    const populated = await Task.findById(appt._id).populate(
      'assignedTo',
      'name email phone jobTitle'
    );

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    sendEmail({
      to: req.customer.email,
      subject: `Appointment Booked: ${appt.title} (${appt.dueDate})`,
      category: 'appointment',
      html: buildNexoraEmailHtml({
        heading: 'Appointment Request Confirmed',
        badge: appt.meetingType,
        bodyHtml: `
          <p>Hi ${req.customer.name},</p>
          <p>Your appointment <strong>${appt.title}</strong> is scheduled for <strong>${appt.dueDate} at ${appt.dueTime}</strong> (${appt.durationMinutes} mins).</p>
          <p>With: <strong>${populated.assignedTo?.name || 'Sales Representative'}</strong></p>
          ${appt.meetingLink ? `<p>Meeting Link: <a href="${appt.meetingLink}">${appt.meetingLink}</a></p>` : ''}
        `,
        ctaLabel: 'Manage Appointments',
        ctaUrl: `${clientUrl}/portal/appointments`,
      }),
    }).catch(() => {});

    if (populated.assignedTo?.email) {
      sendEmail({
        to: populated.assignedTo.email,
        subject: `Customer Appointment Booked: ${appt.title} (${appt.dueDate})`,
        category: 'appointment',
        html: buildNexoraEmailHtml({
          heading: 'New Customer Appointment Scheduled',
          badge: appt.meetingType,
          bodyHtml: `
            <p>Hello ${populated.assignedTo.name},</p>
            <p><strong>${req.customer.name}</strong> (${req.customer.company}) scheduled <strong>${appt.title}</strong> for <strong>${appt.dueDate} at ${appt.dueTime}</strong>.</p>
          `,
          ctaLabel: 'View Follow-ups',
          ctaUrl: `${clientUrl}/followups`,
        }),
      }).catch(() => {});
    }

    emitSync(req, 'crm:sync', { type: 'appointment.created', id: appt._id });
    return res.status(201).json({ appointment: populated });
  } catch (err) {
    return next(err);
  }
}

export async function updateAppointment(req, res, next) {
  try {
    const appt = await Task.findOne({
      _id: req.params.id,
      customerAccountId: req.customer._id,
      type: 'Appointment',
    });
    if (!appt) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const { dueDate, dueTime, meetingType, notes, status } = req.body;
    if (dueDate) appt.dueDate = dueDate;
    if (dueTime) appt.dueTime = dueTime;
    if (meetingType) appt.meetingType = meetingType;
    if (notes !== undefined) appt.notes = notes;
    if (status === 'Cancelled') appt.status = 'Cancelled';
    else if (dueDate || dueTime) appt.status = 'Pending';

    await appt.save();

    await Activity.create({
      type: 'Appointment',
      subject:
        appt.status === 'Cancelled'
          ? `Appointment Cancelled: ${appt.title}`
          : `Appointment Rescheduled: ${appt.title}`,
      description: `Updated to ${appt.dueDate} at ${appt.dueTime} (${appt.status}).`,
      relatedType: 'Customer',
      relatedName: req.customer.company,
      customerAccountId: req.customer._id,
      performedBy: req.customer.name,
      visibleToCustomer: true,
    });

    if (appt.assignedTo) {
      await Notification.create({
        recipientType: 'staff',
        recipientUserId: appt.assignedTo,
        category: 'Tasks',
        title:
          appt.status === 'Cancelled'
            ? 'Customer Cancelled Appointment'
            : 'Customer Rescheduled Appointment',
        message: `${req.customer.name}: "${appt.title}" (${appt.dueDate} ${appt.dueTime}).`,
        link: '/followups',
      });
    }

    const populated = await Task.findById(appt._id).populate(
      'assignedTo',
      'name email phone jobTitle'
    );

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    sendEmail({
      to: req.customer.email,
      subject:
        appt.status === 'Cancelled'
          ? `Appointment Cancelled: ${appt.title}`
          : `Appointment Rescheduled: ${appt.title}`,
      category: 'appointment',
      html: buildNexoraEmailHtml({
        heading:
          appt.status === 'Cancelled'
            ? 'Appointment Cancelled'
            : 'Appointment Rescheduled',
        badge: appt.status,
        bodyHtml: `
          <p>Hi ${req.customer.name},</p>
          <p>Your appointment <strong>${appt.title}</strong> has been updated to <strong>${appt.dueDate} at ${appt.dueTime}</strong> (${appt.status}).</p>
        `,
        ctaLabel: 'View Appointments',
        ctaUrl: `${clientUrl}/portal/appointments`,
      }),
    }).catch(() => {});

    if (populated.assignedTo?.email) {
      sendEmail({
        to: populated.assignedTo.email,
        subject: `Appointment ${appt.status === 'Cancelled' ? 'Cancelled' : 'Rescheduled'}: ${appt.title}`,
        category: 'appointment',
        html: buildNexoraEmailHtml({
          heading:
            appt.status === 'Cancelled'
              ? 'Customer Cancelled Appointment'
              : 'Customer Rescheduled Appointment',
          badge: appt.status,
          bodyHtml: `
            <p>Hello ${populated.assignedTo.name},</p>
            <p><strong>${req.customer.name}</strong> (${req.customer.company}) updated <strong>${appt.title}</strong> to <strong>${appt.dueDate} at ${appt.dueTime}</strong>.</p>
          `,
          ctaLabel: 'View Follow-ups',
          ctaUrl: `${clientUrl}/followups`,
        }),
      }).catch(() => {});
    }

    emitSync(req, 'crm:sync', { type: 'appointment.updated', id: appt._id });
    return res.json({ appointment: populated });
  } catch (err) {
    return next(err);
  }
}

// 6. MY ACTIVITIES
export async function getMyActivities(req, res, next) {
  try {
    const activities = await Activity.find({
      customerAccountId: req.customer._id,
      visibleToCustomer: { $ne: false },
    }).sort({ createdAt: -1 });
    return res.json({ activities });
  } catch (err) {
    return next(err);
  }
}

// 7. SUPPORT TICKETS (Synced with Internal Support Module)
export async function getMyTickets(req, res, next) {
  try {
    const tickets = await Ticket.find({
      customerAccountId: req.customer._id,
    })
      .populate('assignedTo', 'name email jobTitle')
      .sort({ createdAt: -1 });
    return res.json({ tickets });
  } catch (err) {
    return next(err);
  }
}

export async function createMyTicket(req, res, next) {
  try {
    const { subject, category, priority, description } = req.body;
    const count = await Ticket.countDocuments();
    const ticketNumber = `NX-${2050 + count + Math.floor(Math.random() * 90)}`;

    const ticket = await Ticket.create({
      ticketNumber,
      subject: subject.trim(),
      category: category || 'General Support',
      description: description.trim(),
      customerId: req.customer.customerRecordId || null,
      customerAccountId: req.customer._id,
      customerName: req.customer.company,
      priority: priority || 'Medium',
      status: 'Open',
      assignedTo: req.customer.assignedSalesRep?._id || null,
    });

    await Activity.create({
      type: 'Ticket',
      subject: `Support Ticket Opened: ${ticket.ticketNumber}`,
      description: ticket.subject,
      relatedType: 'Ticket',
      relatedId: String(ticket._id),
      relatedName: req.customer.company,
      customerAccountId: req.customer._id,
      performedBy: req.customer.name,
      visibleToCustomer: true,
    });

    if (ticket.assignedTo) {
      await Notification.create({
        recipientType: 'staff',
        recipientUserId: ticket.assignedTo,
        category: 'Support',
        title: `New Customer Ticket ${ticket.ticketNumber}`,
        message: `${req.customer.company}: ${ticket.subject} (${ticket.priority}).`,
        link: '/support',
      });
    }

    const populated = await Ticket.findById(ticket._id).populate(
      'assignedTo',
      'name email jobTitle'
    );

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    sendEmail({
      to: req.customer.email,
      subject: `Support Ticket ${ticket.ticketNumber} Opened: ${ticket.subject}`,
      category: 'ticket',
      html: buildNexoraEmailHtml({
        heading: `Support Ticket ${ticket.ticketNumber} Received`,
        badge: ticket.priority,
        bodyHtml: `
          <p>Hi ${req.customer.name},</p>
          <p>Your support ticket <strong>${ticket.ticketNumber} — ${ticket.subject}</strong> has been created.</p>
          <p>Our team will review it shortly and post updates in your portal.</p>
        `,
        ctaLabel: 'Track Ticket',
        ctaUrl: `${clientUrl}/portal/tickets`,
      }),
    }).catch(() => {});

    if (populated.assignedTo?.email) {
      sendEmail({
        to: populated.assignedTo.email,
        subject: `New Customer Ticket ${ticket.ticketNumber}: ${ticket.subject}`,
        category: 'ticket',
        html: buildNexoraEmailHtml({
          heading: `New Support Ticket ${ticket.ticketNumber}`,
          badge: ticket.priority,
          bodyHtml: `
            <p>Hello ${populated.assignedTo.name},</p>
            <p><strong>${req.customer.name}</strong> (${req.customer.company}) opened ticket <strong>${ticket.ticketNumber} — ${ticket.subject}</strong>.</p>
          `,
          ctaLabel: 'Open Support Tickets',
          ctaUrl: `${clientUrl}/support`,
        }),
      }).catch(() => {});
    }

    emitSync(req, 'crm:sync', { type: 'ticket.created', id: ticket._id });
    return res.status(201).json({ ticket: populated });
  } catch (err) {
    return next(err);
  }
}

export async function rateMyTicket(req, res, next) {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.id,
      customerAccountId: req.customer._id,
    });
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }
    ticket.feedbackScore = Number(req.body.feedbackScore);
    await ticket.save();
    return res.json({ ticket });
  } catch (err) {
    return next(err);
  }
}

// 8. NOTIFICATIONS
export async function getMyNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({
      recipientType: 'customer',
      recipientCustomerId: req.customer._id,
    }).sort({ createdAt: -1 });
    return res.json({ notifications });
  } catch (err) {
    return next(err);
  }
}

export async function markCustomerNotifRead(req, res, next) {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientCustomerId: req.customer._id },
      { read: true }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function markAllCustomerNotifsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipientType: 'customer', recipientCustomerId: req.customer._id },
      { read: true }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

// 9. AUTHORIZED DOCUMENTS
export async function getMyDocuments(req, res, next) {
  try {
    const documents = await Document.find({
      customerAccountId: req.customer._id,
      authorizedForCustomer: true,
    }).sort({ createdAt: -1 });
    return res.json({ documents });
  } catch (err) {
    return next(err);
  }
}

export async function uploadMyDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a file.' });
    }

    const doc = await Document.create({
      title: req.body.title?.trim() || req.file.originalname,
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      category: req.body.category || 'Customer Upload',
      customerAccountId: req.customer._id,
      uploadedByRole: 'customer',
      uploadedByName: req.customer.name,
      authorizedForCustomer: true,
    });

    await Activity.create({
      type: 'Note',
      subject: `Document Uploaded: ${doc.title}`,
      description: `Uploaded ${doc.originalName} (${Math.round(doc.size / 1024)} KB).`,
      relatedType: 'Customer',
      relatedName: req.customer.company,
      customerAccountId: req.customer._id,
      performedBy: req.customer.name,
      visibleToCustomer: true,
    });

    return res.status(201).json({ document: doc });
  } catch (err) {
    return next(err);
  }
}

export async function downloadMyDocument(req, res, next) {
  try {
    const doc = await Document.findOne({
      _id: req.params.id,
      customerAccountId: req.customer._id,
      authorizedForCustomer: true,
    });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const safeFile = path.basename(doc.filename);
    const fullPath = path.join(UPLOADS_DIR, safeFile);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'Stored file missing on disk.' });
    }

    return res.download(fullPath, doc.originalName);
  } catch (err) {
    return next(err);
  }
}

export async function deleteMyDocument(req, res, next) {
  try {
    const doc = await Document.findOne({
      _id: req.params.id,
      customerAccountId: req.customer._id,
      uploadedByRole: 'customer',
    });
    if (!doc) {
      return res
        .status(404)
        .json({ message: 'Document not found or cannot be deleted.' });
    }
    const safeFile = path.basename(doc.filename);
    const fullPath = path.join(UPLOADS_DIR, safeFile);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    await doc.deleteOne();
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

// 10. ANNOUNCEMENTS
export async function getCustomerAnnouncements(req, res, next) {
  try {
    const announcements = await Announcement.find({
      targetAudience: { $in: ['all', 'customers'] },
    })
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 });
    return res.json({ announcements });
  } catch (err) {
    return next(err);
  }
}
