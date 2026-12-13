import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import CustomerAccount from '../models/CustomerAccount.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import Ticket from '../models/Ticket.js';
import Activity from '../models/Activity.js';
import Document from '../models/Document.js';
import Notification from '../models/Notification.js';
import Announcement from '../models/Announcement.js';
import EmailLog from '../models/EmailLog.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';

export async function seedDatabaseIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    await enrichSampleDataIfSparse();
    return;
  }

  console.log('Seeding initial NEXORA CRM & Customer Portal records...');

  const staff = await User.create([
    {
      name: 'Elena Vance',
      email: 'admin@nexoracrm.com',
      password: 'Nexora@123',
      role: 'admin',
      jobTitle: 'VP of Revenue Operations',
      department: 'Executive',
      phone: '+1 (415) 555-0101',
      salesTarget: 0,
      emailVerified: true,
      approvalStatus: 'approved',
    },
    {
      name: 'Reddi Obulesh',
      email: 'reddiobulesh@gmail.com',
      password: 'Nexora@123',
      role: 'admin',
      jobTitle: 'Founder & System Administrator',
      department: 'Executive',
      phone: '+1 (415) 555-0199',
      salesTarget: 0,
      emailVerified: true,
      approvalStatus: 'approved',
    },
    {
      name: 'Marcus Sterling',
      email: 'sales@nexoracrm.com',
      password: 'Nexora@123',
      role: 'sales_executive',
      jobTitle: 'Senior Sales Executive',
      department: 'Enterprise Sales',
      phone: '+1 (415) 555-0142',
      salesTarget: 150000,
      emailVerified: true,
      approvalStatus: 'approved',
    },
    {
      name: 'Hannah Brooks',
      email: 'hannah.brooks@nexoracrm.com',
      password: 'Nexora@123',
      role: 'sales_executive',
      jobTitle: 'Account Executive',
      department: 'Enterprise Sales',
      phone: '+1 (415) 555-0168',
      salesTarget: 135000,
      emailVerified: true,
      approvalStatus: 'approved',
    },
    {
      name: 'Priya Nair',
      email: 'marketing@nexoracrm.com',
      password: 'Nexora@123',
      role: 'marketing_manager',
      jobTitle: 'Growth Marketing Manager',
      department: 'Demand Generation',
      phone: '+1 (415) 555-0177',
      salesTarget: 0,
      emailVerified: true,
      approvalStatus: 'approved',
    },
  ]);

  const marcus = staff[1];
  const hannah = staff[2];

  // Create demo Customer Portal Account + linked Customer record
  const customerPortalUser = await CustomerAccount.create({
    name: 'Rachel Abbott',
    email: 'customer@nexoracrm.com',
    password: 'Customer@123',
    phone: '+1 (415) 555-3920',
    company: 'Lumina Analytics',
    jobTitle: 'Co-Founder & COO',
    address: '548 Market St, San Francisco, CA',
    industry: 'Data & AI',
    assignedSalesRep: marcus._id,
    emailVerified: true,
    approvalStatus: 'approved',
  });

  const luminaCustomer = await Customer.create({
    name: 'Rachel Abbott',
    email: 'customer@nexoracrm.com',
    phone: '+1 (415) 555-3920',
    company: 'Lumina Analytics',
    industry: 'Data & AI',
    category: 'Enterprise',
    segment: 'Enterprise SaaS',
    lifetimeValue: 78500,
    satisfactionScore: 4.9,
    assignedTo: marcus._id,
    portalAccountId: customerPortalUser._id,
    address: '548 Market St, San Francisco, CA',
    notes: 'Strategic Enterprise Customer Portal account.',
  });

  customerPortalUser.customerRecordId = luminaCustomer._id;
  await customerPortalUser.save();

  await Lead.create([
    {
      name: 'Rachel Abbott',
      email: 'customer@nexoracrm.com',
      phone: '+1 (415) 555-3920',
      company: 'Lumina Analytics',
      jobTitle: 'Co-Founder & COO',
      enquirySubject: 'AI Forecasting & 50 Additional Seats',
      serviceInterest: 'Predictive Lead Scoring Add-on',
      source: 'Customer Portal',
      status: 'Qualified',
      priority: 'High',
      assignedTo: marcus._id,
      submittedByCustomer: customerPortalUser._id,
      expectedValue: 24000,
      score: 91,
      notes: 'Customer requested Q1 seat expansion and predictive forecasting rollout.',
    },
    {
      name: 'Rachel Abbott',
      email: 'customer@nexoracrm.com',
      phone: '+1 (415) 555-3920',
      company: 'Lumina Analytics',
      jobTitle: 'Co-Founder & COO',
      enquirySubject: 'Custom SSO & Audit Compliance Pack',
      serviceInterest: 'Enterprise Security Package',
      source: 'Customer Portal',
      status: 'Contacted',
      priority: 'Medium',
      assignedTo: marcus._id,
      submittedByCustomer: customerPortalUser._id,
      expectedValue: 9600,
      score: 78,
      notes: 'Marcus shared SAML metadata instructions.',
    },
    {
      name: 'Liam Foster',
      email: 'liam.foster@apexcloud.io',
      phone: '+1 (650) 412-8891',
      company: 'Apex Cloud Systems',
      jobTitle: 'VP of Infrastructure',
      enquirySubject: 'Enterprise Multi-Region Deployment',
      source: 'Website',
      status: 'Qualified',
      priority: 'High',
      assignedTo: marcus._id,
      expectedValue: 48000,
      score: 92,
      notes: 'Requested multi-region deployment quote and SOC-2 report.',
    },
    {
      name: 'David Kim',
      email: 'dkim@northstarlogistics.com',
      phone: '+1 (206) 555-7741',
      company: 'Northstar Logistics',
      jobTitle: 'Head of Revenue',
      enquirySubject: 'Fleet CRM Automation',
      source: 'Social Media',
      status: 'New',
      priority: 'High',
      assignedTo: hannah._id,
      expectedValue: 27000,
      score: 78,
      notes: 'Downloaded Enterprise Pipeline Playbook.',
    },
  ]);

  await Deal.create([
    {
      title: 'Lumina Analytics — 2027 Enterprise Expansion',
      company: 'Lumina Analytics',
      customerId: luminaCustomer._id,
      customerAccountId: customerPortalUser._id,
      assignedTo: marcus._id,
      value: 54000,
      stage: 'Negotiation',
      probability: 80,
      expectedCloseDate: '2026-12-22',
      proposalSummary: 'Includes 50 Enterprise Suite seats, AI Forecasting module, and 24/7 Concierge SLA.',
      visibleToCustomer: true,
      notes: 'Legal reviewing annual renewal terms.',
    },
    {
      title: 'Lumina Analytics — Onboarding & Migration Package',
      company: 'Lumina Analytics',
      customerId: luminaCustomer._id,
      customerAccountId: customerPortalUser._id,
      assignedTo: marcus._id,
      value: 14500,
      stage: 'Won',
      probability: 100,
      expectedCloseDate: '2026-11-28',
      proposalSummary: 'Completed historical CRM migration and team enablement.',
      visibleToCustomer: true,
      wonLostReason: 'Fast implementation and dedicated engineering support.',
    },
  ]);

  await Task.create([
    {
      title: 'Q1 Renewal & Roadmap Review — Lumina Analytics',
      type: 'Appointment',
      dueDate: '2026-12-12',
      dueTime: '14:00',
      durationMinutes: 45,
      meetingType: 'Video Call',
      meetingLink: 'https://meet.nexoracrm.com/lumina-qbr',
      priority: 'High',
      status: 'Confirmed',
      assignedTo: marcus._id,
      customerAccountId: customerPortalUser._id,
      relatedType: 'Customer',
      relatedName: 'Lumina Analytics',
      notes: 'Walk through 2027 expansion proposal and AI scoring features.',
    },
    {
      title: 'SSO Configuration Follow-up — Lumina Analytics',
      type: 'Appointment',
      dueDate: '2026-12-16',
      dueTime: '11:00',
      durationMinutes: 30,
      meetingType: 'Phone Call',
      priority: 'Medium',
      status: 'Pending',
      assignedTo: marcus._id,
      customerAccountId: customerPortalUser._id,
      relatedType: 'Customer',
      relatedName: 'Lumina Analytics',
      notes: 'Verify Okta certificate rotation.',
    },
  ]);

  await Ticket.create([
    {
      ticketNumber: 'NX-2041',
      subject: 'SAML SSO Metadata Sync Assistance',
      category: 'Authentication & SSO',
      description: 'Need updated ACS URL for our staging identity provider rotation.',
      customerId: luminaCustomer._id,
      customerAccountId: customerPortalUser._id,
      customerName: 'Lumina Analytics',
      priority: 'High',
      status: 'In Progress',
      assignedTo: marcus._id,
      resolutionNotes: 'Shared staging ACS endpoint; awaiting customer verification.',
    },
    {
      ticketNumber: 'NX-2038',
      subject: 'Invoice Copy for November Renewal',
      category: 'Billing',
      description: 'Requesting PDF copy of November onboarding invoice for finance.',
      customerId: luminaCustomer._id,
      customerAccountId: customerPortalUser._id,
      customerName: 'Lumina Analytics',
      priority: 'Low',
      status: 'Resolved',
      assignedTo: marcus._id,
      resolutionNotes: 'Uploaded signed invoice PDF to Documents portal.',
      feedbackScore: 5,
      resolvedAt: new Date(),
    },
  ]);

  await Activity.create([
    {
      type: 'Deal',
      subject: 'Proposal Shared: 2027 Enterprise Expansion',
      description: 'Marcus Sterling updated proposal stage to Negotiation ($54,000).',
      relatedType: 'Customer',
      relatedName: 'Lumina Analytics',
      customerAccountId: customerPortalUser._id,
      performedBy: 'Marcus Sterling',
      visibleToCustomer: true,
    },
    {
      type: 'Appointment',
      subject: 'Appointment Confirmed for Dec 12',
      description: 'Q1 Renewal & Roadmap Review scheduled at 14:00.',
      relatedType: 'Customer',
      relatedName: 'Lumina Analytics',
      customerAccountId: customerPortalUser._id,
      performedBy: 'Marcus Sterling',
      visibleToCustomer: true,
    },
    {
      type: 'Ticket',
      subject: 'Support Ticket NX-2041 Updated',
      description: 'Agent provided staging ACS endpoint instructions.',
      relatedType: 'Customer',
      relatedName: 'Lumina Analytics',
      customerAccountId: customerPortalUser._id,
      performedBy: 'NEXORA Support',
      visibleToCustomer: true,
    },
  ]);

  // Create real downloadable welcome pack file in uploads/
  const welcomeFilename = 'nexora-enterprise-welcome-pack.txt';
  fs.writeFileSync(
    path.join(UPLOADS_DIR, welcomeFilename),
    'NEXORA CRM — Enterprise Customer Welcome & SLA Overview\nAccount: Lumina Analytics\nAssigned Sales Rep: Marcus Sterling (sales@nexoracrm.com)\nSupport SLA: 24/7 Priority Concierge\n',
    'utf8'
  );

  await Document.create([
    {
      title: 'Enterprise Welcome & SLA Overview',
      originalName: 'NEXORA_Enterprise_Welcome_SLA.txt',
      filename: welcomeFilename,
      mimeType: 'text/plain',
      size: 196,
      category: 'Contract',
      customerAccountId: customerPortalUser._id,
      uploadedByRole: 'staff',
      uploadedByName: 'Marcus Sterling',
      authorizedForCustomer: true,
    },
  ]);

  await Notification.create([
    {
      recipientType: 'customer',
      recipientCustomerId: customerPortalUser._id,
      category: 'Deals',
      title: 'Deal Proposal Updated',
      message: 'Your 2027 Enterprise Expansion deal is now in Negotiation (80%).',
      link: '/portal/deals',
    },
    {
      recipientType: 'customer',
      recipientCustomerId: customerPortalUser._id,
      category: 'Appointments',
      title: 'Upcoming Appointment Confirmed',
      message: 'Q1 Renewal & Roadmap Review with Marcus Sterling on Dec 12 at 14:00.',
      link: '/portal/appointments',
    },
    {
      recipientType: 'staff',
      recipientUserId: marcus._id,
      category: 'Leads',
      title: 'Customer Enquiry Assigned',
      message: 'Lumina Analytics submitted an enquiry for AI Forecasting & 50 Additional Seats.',
      link: '/leads',
    },
  ]);

  console.log('Seed complete! Demo Customer: customer@nexoracrm.com / Customer@123 | Staff: admin@nexoracrm.com / Nexora@123');
  await enrichSampleDataIfSparse();
}

async function enrichSampleDataIfSparse() {
  const marcus = await User.findOne({ email: 'sales@nexoracrm.com' });
  const hannah = await User.findOne({ email: 'hannah.brooks@nexoracrm.com' });
  let devon = await User.findOne({ email: 'devon.patel@nexoracrm.com' });

  const ownerAdmin = await User.findOne({ email: 'reddiobulesh@gmail.com' });
  if (!ownerAdmin) {
    await User.create({
      name: 'Reddi Obulesh',
      email: 'reddiobulesh@gmail.com',
      password: 'Nexora@123',
      role: 'admin',
      jobTitle: 'Founder & System Administrator',
      department: 'Executive',
      phone: '+1 (415) 555-0199',
      salesTarget: 0,
      emailVerified: true,
      approvalStatus: 'approved',
    });
  } else if (ownerAdmin.approvalStatus !== 'approved' || !ownerAdmin.emailVerified) {
    ownerAdmin.approvalStatus = 'approved';
    ownerAdmin.emailVerified = true;
    await ownerAdmin.save();
  }

  // Ensure existing seeded demo accounts remain verified and approved
  await User.updateMany(
    {
      email: {
        $in: [
          'admin@nexoracrm.com',
          'sales@nexoracrm.com',
          'hannah.brooks@nexoracrm.com',
          'marketing@nexoracrm.com',
          'devon.patel@nexoracrm.com',
          'reddiobulesh@gmail.com',
        ],
      },
    },
    { $set: { emailVerified: true, approvalStatus: 'approved' } }
  );
  await CustomerAccount.updateMany(
    { email: 'customer@nexoracrm.com' },
    { $set: { emailVerified: true, approvalStatus: 'approved' } }
  );

  if (!devon) {
    devon = await User.create({
      name: 'Devon Patel',
      email: 'devon.patel@nexoracrm.com',
      password: 'Nexora@123',
      role: 'sales_executive',
      jobTitle: 'Mid-Market Account Executive',
      department: 'Mid-Market',
      phone: '+1 (415) 555-0194',
      salesTarget: 120000,
      emailVerified: true,
      approvalStatus: 'approved',
    });
  }

  const custCount = await Customer.countDocuments();
  if (custCount < 6 && marcus && hannah) {
    const extraCustomers = [
      {
        name: 'Victor Alvarez',
        email: 'valvarez@meridianbuild.com',
        phone: '+1 (305) 555-4481',
        company: 'Meridian Construction Tech',
        industry: 'Construction SaaS',
        category: 'Mid-Market',
        segment: 'Mid-Market',
        lifetimeValue: 42800,
        satisfactionScore: 4.6,
        assignedTo: marcus._id,
        address: '1200 Brickell Ave, Miami, FL',
        notes: 'Expanding regional sales team from 25 to 60 reps.',
      },
      {
        name: 'Nadia Kowalski',
        email: 'n.kowalski@polarisbio.com',
        phone: '+1 (617) 555-8290',
        company: 'Polaris Biotech',
        industry: 'Life Sciences',
        category: 'Enterprise',
        segment: 'Enterprise SaaS',
        lifetimeValue: 112000,
        satisfactionScore: 4.8,
        assignedTo: hannah._id,
        address: '215 Kendall Square, Cambridge, MA',
        notes: 'Uses custom approval workflows and automated follow-ups.',
      },
      {
        name: 'Owen Gallagher',
        email: 'owen@harborfintech.io',
        phone: '+1 (212) 555-7134',
        company: 'Harbor FinTech',
        industry: 'Financial Services',
        category: 'SMB',
        segment: 'SMB Growth',
        lifetimeValue: 19200,
        satisfactionScore: 4.4,
        assignedTo: devon._id,
        address: '88 Pine St, New York, NY',
        notes: 'Interested in upgrading to Enterprise Suite next quarter.',
      },
      {
        name: 'Claire Lin',
        email: 'claire.lin@apexcloud.io',
        phone: '+1 (650) 555-8821',
        company: 'Apex Cloud Systems',
        industry: 'Cloud Infrastructure',
        category: 'Enterprise',
        segment: 'Enterprise SaaS',
        lifetimeValue: 96400,
        satisfactionScore: 4.9,
        assignedTo: marcus._id,
        address: '400 Castro St, Mountain View, CA',
        notes: 'Multi-region enterprise CRM deployment with SSO enabled.',
      },
      {
        name: 'Daniel Vance',
        email: 'dvance@cobaltfin.com',
        phone: '+1 (617) 555-1844',
        company: 'Cobalt Financial',
        industry: 'Wealth Tech',
        category: 'Mid-Market',
        segment: 'Mid-Market',
        lifetimeValue: 34600,
        satisfactionScore: 4.5,
        assignedTo: devon._id,
        address: '100 Federal St, Boston, MA',
        notes: 'Quarterly account review completed with strong retention.',
      },
    ];
    for (const c of extraCustomers) {
      const exists = await Customer.findOne({ email: c.email });
      if (!exists) await Customer.create(c);
    }
  }

  const leadCount = await Lead.countDocuments();
  if (leadCount < 10 && marcus && hannah) {
    const extraLeads = [
      {
        name: 'Sarah Jenkins',
        email: 's.jenkins@veridianhealth.org',
        phone: '+1 (312) 555-2409',
        company: 'Veridian Health',
        jobTitle: 'Director of Operations',
        source: 'Referral',
        status: 'Contacted',
        priority: 'High',
        assignedTo: marcus._id,
        expectedValue: 32500,
        score: 84,
        notes: 'Evaluating replacement for legacy spreadsheet pipeline.',
      },
      {
        name: 'Amara Okafor',
        email: 'amara@brightlineretail.com',
        phone: '+1 (646) 555-9312',
        company: 'Brightline Retail Group',
        jobTitle: 'Chief Commercial Officer',
        source: 'Advertisement',
        status: 'Qualified',
        priority: 'Medium',
        assignedTo: hannah._id,
        expectedValue: 41000,
        score: 81,
        notes: 'Interested in Email Campaigns + Customer 360 modules.',
      },
      {
        name: 'Carlos Mendez',
        email: 'cmendez@solisenergy.co',
        phone: '+1 (512) 555-6604',
        company: 'Solis Energy Corp',
        jobTitle: 'Sales Operations Lead',
        source: 'Email',
        status: 'New',
        priority: 'Medium',
        assignedTo: devon._id,
        expectedValue: 19500,
        score: 64,
        notes: 'Replied to Q4 webinar follow-up sequence.',
      },
      {
        name: 'Trevor Walsh',
        email: 'twalsh@cobaltfin.com',
        phone: '+1 (617) 555-1840',
        company: 'Cobalt Financial',
        jobTitle: 'IT Procurement Manager',
        source: 'Website',
        status: 'Unqualified',
        priority: 'Low',
        assignedTo: devon._id,
        expectedValue: 8500,
        score: 38,
        notes: 'Budget frozen until Q3 next year.',
      },
      {
        name: 'Maya Krishnan',
        email: 'maya@aurorabiotech.com',
        phone: '+1 (858) 555-4310',
        company: 'Aurora BioTech',
        jobTitle: 'VP Revenue Operations',
        source: 'Direct Contact',
        status: 'Converted',
        priority: 'High',
        assignedTo: marcus._id,
        expectedValue: 44000,
        score: 95,
        notes: 'Converted cleanly after Q4 executive workshop.',
      },
      {
        name: 'Noah Fitzgerald',
        email: 'n.fitzgerald@crestline.io',
        phone: '+1 (206) 555-9183',
        company: 'Crestline Freight',
        jobTitle: 'Head of Partnerships',
        source: 'Referral',
        status: 'Converted',
        priority: 'High',
        assignedTo: marcus._id,
        expectedValue: 29800,
        score: 91,
        notes: 'Signed initial pilot contract for 30 reps.',
      },
      {
        name: 'Elena Rostova',
        email: 'elena@stratosmedia.co',
        phone: '+1 (310) 555-7745',
        company: 'Stratos Digital Media',
        jobTitle: 'Growth Lead',
        source: 'Social Media',
        status: 'New',
        priority: 'Medium',
        assignedTo: marcus._id,
        expectedValue: 21500,
        score: 76,
        notes: 'Requested marketing attribution demo.',
      },
    ];
    for (const l of extraLeads) {
      const exists = await Lead.findOne({ email: l.email });
      if (!exists) await Lead.create(l);
    }
  }

  const dealCount = await Deal.countDocuments();
  if (dealCount < 9 && marcus && hannah) {
    const meridian = await Customer.findOne({ company: 'Meridian Construction Tech' });
    const polaris = await Customer.findOne({ company: 'Polaris Biotech' });
    const harbor = await Customer.findOne({ company: 'Harbor FinTech' });
    const luminaPortal = await CustomerAccount.findOne({ email: 'customer@nexoracrm.com' });
    const luminaCustomer = await Customer.findOne({ email: 'customer@nexoracrm.com' });

    const extraDeals = [
      {
        title: 'Apex Cloud Annual License',
        company: 'Apex Cloud Systems',
        customerId: meridian?._id || null,
        assignedTo: marcus._id,
        value: 48000,
        stage: 'Negotiation',
        probability: 80,
        expectedCloseDate: '2026-12-18',
        notes: 'Legal reviewing indemnity clause.',
      },
      {
        title: 'Veridian Security & CRM Suite',
        company: 'Veridian Health',
        customerId: meridian?._id || null,
        assignedTo: marcus._id,
        value: 32500,
        stage: 'Proposal',
        probability: 60,
        expectedCloseDate: '2026-12-22',
        notes: 'Proposal deck presented to VP of Ops.',
      },
      {
        title: 'Northstar Fleet CRM Rollout',
        company: 'Northstar Logistics',
        customerId: polaris?._id || null,
        assignedTo: hannah._id,
        value: 27000,
        stage: 'Qualified',
        probability: 35,
        expectedCloseDate: '2026-12-29',
        notes: 'Technical discovery completed.',
      },
      {
        title: 'Brightline Omnichannel CRM',
        company: 'Brightline Retail Group',
        customerId: harbor?._id || null,
        assignedTo: hannah._id,
        value: 41000,
        stage: 'New Lead',
        probability: 15,
        expectedCloseDate: '2027-01-14',
        notes: 'Initial stakeholder call booked.',
      },
      {
        title: 'Polaris Biotech AI Scoring Upgrade',
        company: 'Polaris Biotech',
        customerId: polaris?._id || null,
        assignedTo: hannah._id,
        value: 38400,
        stage: 'Won',
        probability: 100,
        expectedCloseDate: '2026-12-02',
        wonLostReason: 'Executive sponsor championed predictive forecasting.',
      },
      {
        title: 'Cobalt Legacy Migration',
        company: 'Cobalt Financial',
        customerId: harbor?._id || null,
        assignedTo: devon._id,
        value: 16500,
        stage: 'Lost',
        probability: 0,
        expectedCloseDate: '2026-11-30',
        wonLostReason: 'Budget freeze until Q3 2027',
      },
      {
        title: 'Lumina Analytics — Predictive API Integration',
        company: 'Lumina Analytics',
        customerId: luminaCustomer?._id || null,
        customerAccountId: luminaPortal?._id || null,
        assignedTo: marcus._id,
        value: 22800,
        stage: 'Proposal',
        probability: 60,
        expectedCloseDate: '2026-12-24',
        proposalSummary: 'Bi-directional warehouse sync & real-time webhook API package.',
        visibleToCustomer: true,
        notes: 'Architecture sign-off scheduled for next week.',
      },
      {
        title: 'Aurora BioTech Enterprise Rollout',
        company: 'Aurora BioTech',
        customerId: meridian?._id || null,
        assignedTo: marcus._id,
        value: 44000,
        stage: 'Won',
        probability: 100,
        expectedCloseDate: '2026-12-04',
        wonLostReason: 'Strong executive alignment on workflow automation.',
      },
    ];
    for (const d of extraDeals) {
      const exists = await Deal.findOne({ title: d.title });
      if (!exists) await Deal.create(d);
    }
  }

  const luminaPortal = await CustomerAccount.findOne({ email: 'customer@nexoracrm.com' });
  const taskCount = await Task.countDocuments();
  if (taskCount < 8 && marcus && hannah) {
    const extraTasks = [
      {
        title: 'Send revised SLA proposal to Veridian Health',
        type: 'Follow-up',
        dueDate: '2026-12-08',
        dueTime: '11:30',
        priority: 'High',
        status: 'Pending',
        assignedTo: marcus._id,
        relatedType: 'Deal',
        relatedName: 'Veridian Security & CRM Suite',
      },
      {
        title: 'Discovery Call — Northstar Logistics',
        type: 'Call',
        dueDate: '2026-12-09',
        dueTime: '10:00',
        priority: 'Medium',
        status: 'Pending',
        assignedTo: hannah._id,
        relatedType: 'Lead',
        relatedName: 'David Kim',
      },
      {
        title: 'Log contract onboarding checklist for Polaris Biotech',
        type: 'Reminder',
        dueDate: '2026-12-07',
        dueTime: '16:00',
        priority: 'High',
        status: 'Overdue',
        assignedTo: hannah._id,
        relatedType: 'Customer',
        relatedName: 'Polaris Biotech',
      },
      {
        title: 'Prepare Predictive API pricing deck for Lumina Analytics',
        type: 'Follow-up',
        dueDate: '2026-12-10',
        dueTime: '15:00',
        priority: 'High',
        status: 'Pending',
        assignedTo: marcus._id,
        relatedType: 'Deal',
        relatedName: 'Lumina Analytics — Predictive API Integration',
      },
      {
        title: 'Executive Security Architecture Review — Lumina Analytics',
        type: 'Appointment',
        dueDate: '2026-12-19',
        dueTime: '10:30',
        durationMinutes: 45,
        meetingType: 'Video Call',
        meetingLink: 'https://meet.nexoracrm.com/lumina-security',
        priority: 'Medium',
        status: 'Confirmed',
        assignedTo: marcus._id,
        customerAccountId: luminaPortal?._id || null,
        relatedType: 'Customer',
        relatedName: 'Lumina Analytics',
        notes: 'Review SAML certificate rotation & webhook signatures.',
      },
      {
        title: 'Complete Aurora BioTech kickoff handoff',
        type: 'Meeting',
        dueDate: '2026-12-05',
        dueTime: '09:30',
        priority: 'Low',
        status: 'Completed',
        assignedTo: marcus._id,
        relatedType: 'Customer',
        relatedName: 'Aurora BioTech',
      },
    ];
    for (const t of extraTasks) {
      const exists = await Task.findOne({ title: t.title });
      if (!exists) await Task.create(t);
    }
  }

  // Enrich Tickets
  const ticketCount = await Ticket.countDocuments();
  if (ticketCount < 5 && marcus && hannah) {
    const extraTickets = [
      {
        ticketNumber: 'NX-2042',
        subject: 'Webhook Event Retry Configuration',
        category: 'API & Integrations',
        description: 'Requesting guidance on configuring exponential backoff for CRM webhooks.',
        customerAccountId: luminaPortal?._id || null,
        customerName: 'Lumina Analytics',
        priority: 'Medium',
        status: 'Open',
        assignedTo: marcus._id,
      },
      {
        ticketNumber: 'NX-2043',
        subject: 'Custom Export Permissions for Regional Managers',
        category: 'Access & Roles',
        description: 'Regional leads need CSV report export access without admin privilege.',
        customerName: 'Meridian Construction Tech',
        priority: 'High',
        status: 'In Progress',
        assignedTo: marcus._id,
        resolutionNotes: 'Configured custom sales report permission policy.',
      },
      {
        ticketNumber: 'NX-2044',
        subject: 'SPF/DKIM Verification for Marketing Domain',
        category: 'Email Deliverability',
        description: 'Need DNS TXT validation check before launching Q4 newsletter.',
        customerName: 'Polaris Biotech',
        priority: 'High',
        status: 'Resolved',
        assignedTo: hannah._id,
        resolutionNotes: 'Verified SPF & DKIM propagation cleanly.',
        feedbackScore: 5,
        resolvedAt: new Date(),
      },
      {
        ticketNumber: 'NX-2045',
        subject: 'Add 10 Additional User Seats to Annual Plan',
        category: 'Billing',
        description: 'Onboarding new mid-market AE cohort in January.',
        customerName: 'Harbor FinTech',
        priority: 'Low',
        status: 'Closed',
        assignedTo: devon?._id || marcus._id,
        resolutionNotes: 'Seats provisioned and prorated invoice issued.',
        resolvedAt: new Date(),
      },
    ];
    for (const tk of extraTickets) {
      const exists = await Ticket.findOne({ ticketNumber: tk.ticketNumber });
      if (!exists) await Ticket.create(tk);
    }
  }

  // Enrich Activities
  const activityCount = await Activity.countDocuments();
  if (activityCount < 8 && marcus) {
    const extraActivities = [
      {
        type: 'Call',
        subject: 'Discovery Call: Apex Cloud Systems',
        description: 'Reviewed multi-region SSO requirements and seat rollout schedule.',
        relatedType: 'Customer',
        relatedName: 'Apex Cloud Systems',
        performedBy: 'Marcus Sterling',
        visibleToCustomer: false,
      },
      {
        type: 'Email',
        subject: 'Proposal Follow-up Sent to Veridian Health',
        description: 'Sent updated SLA breakdown and implementation timeline.',
        relatedType: 'Deal',
        relatedName: 'Veridian Health',
        performedBy: 'Marcus Sterling',
        visibleToCustomer: false,
      },
      {
        type: 'Meeting',
        subject: 'Q4 Growth Campaign Alignment',
        description: 'Synced Marketing attribution tracking with Enterprise Sales pipeline.',
        relatedType: 'Campaign',
        relatedName: 'Q4 AI Launch',
        performedBy: 'Priya Nair',
        visibleToCustomer: false,
      },
      {
        type: 'Deal',
        subject: 'New API Proposal Shared: Predictive Integration',
        description: 'Marcus Sterling created Predictive API Integration proposal ($22,800).',
        relatedType: 'Deal',
        relatedName: 'Lumina Analytics',
        customerAccountId: luminaPortal?._id || null,
        performedBy: 'Marcus Sterling',
        visibleToCustomer: true,
      },
      {
        type: 'Ticket',
        subject: 'Support Ticket NX-2042 Opened',
        description: 'Webhook Event Retry Configuration logged by Lumina Analytics.',
        relatedType: 'Ticket',
        relatedName: 'Lumina Analytics',
        customerAccountId: luminaPortal?._id || null,
        performedBy: 'Rachel Abbott',
        visibleToCustomer: true,
      },
    ];
    for (const act of extraActivities) {
      const exists = await Activity.findOne({ subject: act.subject });
      if (!exists) await Activity.create(act);
    }
  }

  // Enrich Customer Portal Documents with real downloadable files
  if (luminaPortal && (await Document.countDocuments({ customerAccountId: luminaPortal._id })) < 3) {
    const extraDocs = [
      {
        title: '2027 Enterprise Expansion Proposal Summary',
        originalName: 'NEXORA_2027_Proposal_Summary.txt',
        filename: 'nexora-2027-proposal-summary.txt',
        category: 'Proposal',
        content:
          'NEXORA CRM — 2027 Enterprise Expansion Proposal\nClient: Lumina Analytics\nValue: $54,000 Annual\nIncludes: 50 Enterprise Seats, AI Forecasting, 24/7 Concierge SLA.\n',
      },
      {
        title: 'SOC-2 Security & SSO Compliance Brief',
        originalName: 'Lumina_Security_Compliance_SOC2.txt',
        filename: 'lumina-security-soc2-brief.txt',
        category: 'Compliance',
        content:
          'NEXORA CRM Security Brief\n- AES-256 Encryption at rest & TLS 1.3 in transit\n- Email OTP Login Verification & Admin Access Approval\n- SAML 2.0 / Okta Metadata Compatible\n',
      },
      {
        title: 'November Onboarding Invoice #INV-2048',
        originalName: 'November_Onboarding_Invoice.txt',
        filename: 'november-onboarding-invoice.txt',
        category: 'Invoice',
        content:
          'INVOICE #INV-2048\nBilled To: Lumina Analytics\nPackage: Onboarding & Migration Package\nAmount Paid: $14,500.00\nStatus: PAID\n',
      },
    ];
    for (const d of extraDocs) {
      const exists = await Document.findOne({ filename: d.filename });
      if (!exists) {
        fs.writeFileSync(path.join(UPLOADS_DIR, d.filename), d.content, 'utf8');
        await Document.create({
          title: d.title,
          originalName: d.originalName,
          filename: d.filename,
          mimeType: 'text/plain',
          size: Buffer.byteLength(d.content, 'utf8'),
          category: d.category,
          customerAccountId: luminaPortal._id,
          uploadedByRole: 'staff',
          uploadedByName: 'Marcus Sterling',
          authorizedForCustomer: true,
        });
      }
    }
  }

  // Enrich Staff & Customer Notifications across all roles
  const elena = await User.findOne({ email: 'admin@nexoracrm.com' });
  const priya = await User.findOne({ email: 'marketing@nexoracrm.com' });
  const reddi = await User.findOne({ email: 'reddiobulesh@gmail.com' });
  const notifSeeds = [
    ...(elena
      ? [
          {
            recipientType: 'staff',
            recipientUserId: elena._id,
            category: 'Deals',
            title: 'Enterprise Deal Nearing Close',
            message: 'Lumina Analytics 2027 Expansion ($54,000) reached Negotiation (80%).',
            link: '/deals',
          },
          {
            recipientType: 'staff',
            recipientUserId: elena._id,
            category: 'Announcements',
            title: 'Q4 Platform Upgrade Scheduled',
            message: 'Review upcoming release notes and customer email broadcast.',
            link: '/announcements',
          },
        ]
      : []),
    ...(reddi
      ? [
          {
            recipientType: 'staff',
            recipientUserId: reddi._id,
            category: 'Deals',
            title: 'Aurora BioTech Deal Closed Won',
            message: 'Marcus Sterling closed Aurora BioTech Enterprise Rollout ($44,000).',
            link: '/deals',
          },
          {
            recipientType: 'staff',
            recipientUserId: reddi._id,
            category: 'Approvals',
            title: 'Access Governance Active',
            message: 'New staff & customer registrations require OTP verification and Admin approval.',
            link: '/employees',
          },
        ]
      : []),
    ...(marcus
      ? [
          {
            recipientType: 'staff',
            recipientUserId: marcus._id,
            category: 'Tasks',
            title: 'Follow-up Due Today: Veridian Health',
            message: 'Send revised SLA proposal deck by 11:30 AM.',
            link: '/followups',
          },
          {
            recipientType: 'staff',
            recipientUserId: marcus._id,
            category: 'Support',
            title: 'Ticket NX-2042 Assigned',
            message: 'Lumina Analytics requested Webhook Event Retry Configuration help.',
            link: '/support',
          },
        ]
      : []),
    ...(priya
      ? [
          {
            recipientType: 'staff',
            recipientUserId: priya._id,
            category: 'Campaigns',
            title: 'Q4 AI Launch Metrics Updated',
            message: 'Email open rate climbed to 68.4% across Enterprise SaaS segment.',
            link: '/campaigns',
          },
          {
            recipientType: 'staff',
            recipientUserId: priya._id,
            category: 'Leads',
            title: 'New Inbound Marketing Leads',
            message: '3 new high-intent leads captured from Social Media & Referral channels.',
            link: '/leads',
          },
        ]
      : []),
    ...(luminaPortal
      ? [
          {
            recipientType: 'customer',
            recipientCustomerId: luminaPortal._id,
            category: 'Announcements',
            title: 'New Q4 Security & AI Pipeline Release',
            message: 'Explore Email OTP protection and predictive forecasting updates.',
            link: '/portal/announcements',
          },
          {
            recipientType: 'customer',
            recipientCustomerId: luminaPortal._id,
            category: 'Support',
            title: 'Ticket NX-2041 Active Investigation',
            message: 'Support shared SAML staging ACS URL instructions for your review.',
            link: '/portal/tickets',
          },
        ]
      : []),
  ];
  for (const n of notifSeeds) {
    const exists = await Notification.findOne({
      recipientType: n.recipientType,
      recipientUserId: n.recipientUserId || null,
      recipientCustomerId: n.recipientCustomerId || null,
      title: n.title,
    });
    if (!exists) await Notification.create(n);
  }

  // Enrich Announcements (for both Internal Staff & Customer Portal)
  if ((await Announcement.countDocuments()) === 0) {
    await Announcement.create([
      {
        title: 'Q4 NEXORA CRM v2.4 — Real-Time OTP & Portal Sync Live',
        message:
          'All workspaces now include 6-digit Email OTP security, Admin registration approvals, live Socket.IO notifications, and responsive mobile views across every dashboard.',
        priority: 'Important',
        targetAudience: 'all',
        sendEmailBroadcast: false,
        createdBy: reddi?._id || elena?._id || null,
      },
      {
        title: 'Enterprise Holiday SLA & Dedicated Concierge Coverage',
        message:
          'Our Customer Success and Support Engineering teams will maintain 24/7 Priority Concierge response SLAs throughout December for all active Enterprise accounts.',
        priority: 'Normal',
        targetAudience: 'customers',
        sendEmailBroadcast: false,
        createdBy: elena?._id || reddi?._id || null,
      },
      {
        title: 'End-of-Quarter Pipeline Hygiene & Forecasting Cutoff',
        message:
          'Sales Executives: Please update expected close dates and deal probability stages in /pipeline before Friday 5:00 PM PST for executive revenue reporting.',
        priority: 'Urgent',
        targetAudience: 'staff',
        sendEmailBroadcast: false,
        createdBy: elena?._id || reddi?._id || null,
      },
    ]);
  }

  // Enrich Email Delivery Logs for Campaigns -> Delivery Logs tab
  if ((await EmailLog.countDocuments()) === 0) {
    await EmailLog.create([
      {
        to: 'customer@nexoracrm.com',
        subject: 'New Proposal Ready: Lumina Analytics — 2027 Enterprise Expansion',
        category: 'deal',
        status: 'sent',
        messageId: 'seed-msg-deal-01',
      },
      {
        to: 's.jenkins@veridianhealth.org',
        subject: 'Welcome to NEXORA CRM, Sarah Jenkins',
        category: 'welcome',
        status: 'sent',
        messageId: 'seed-msg-lead-02',
      },
      {
        to: 'n.kowalski@polarisbio.com',
        subject: 'Q4 AI Forecasting Webinar Invitation',
        category: 'campaign',
        status: 'sent',
        campaignId: 'camp-01',
        messageId: 'seed-msg-camp-03',
      },
      {
        to: 'reddiobulesh@gmail.com',
        subject: '[NEXORA Announcement] Q4 NEXORA CRM v2.4 Live',
        category: 'announcement',
        status: 'sent',
        messageId: 'seed-msg-ann-04',
      },
      {
        to: 'sales@nexoracrm.com',
        subject: 'Verify Your NEXORA CRM Staff Sign-In',
        category: 'otp',
        status: 'sent',
        messageId: 'seed-msg-otp-05',
      },
    ]);
  }

  // Ensure every active/approved Sales Executive has starter data across every CRM page
  const allSalesReps = await User.find({
    role: 'sales_executive',
    status: 'Active',
    approvalStatus: 'approved',
  });
  for (const rep of allSalesReps) {
    await ensureSalesRepStarterData(rep);
  }
}

export async function ensureSalesRepStarterData(repUser) {
  if (!repUser?._id || repUser.role !== 'sales_executive') return;

  const repId = repUser._id;
  const tag = String(repId).slice(-5);

  const [leadCount, custCount, dealCount, taskCount, ticketCount, notifCount] =
    await Promise.all([
      Lead.countDocuments({ assignedTo: repId }),
      Customer.countDocuments({ assignedTo: repId }),
      Deal.countDocuments({ assignedTo: repId }),
      Task.countDocuments({ assignedTo: repId }),
      Ticket.countDocuments({ assignedTo: repId }),
      Notification.countDocuments({ recipientUserId: repId }),
    ]);

  if (!repUser.salesTarget || repUser.salesTarget === 0) {
    await User.updateOne({ _id: repId }, { $set: { salesTarget: 150000 } }).catch(() => {});
  }

  if (custCount === 0) {
    await Customer.create([
      {
        name: 'Sophia Bennett',
        email: `s.bennett.${tag}@horizoncloud.io`,
        phone: '+1 (415) 555-3120',
        company: 'Horizon Cloud Corp',
        industry: 'Cloud SaaS',
        category: 'Enterprise',
        segment: 'Enterprise SaaS',
        lifetimeValue: 64500,
        satisfactionScore: 4.8,
        assignedTo: repId,
        address: '620 Folsom St, San Francisco, CA',
        notes: 'Key enterprise account assigned for Q1 expansion.',
      },
      {
        name: 'Ethan Brooks',
        email: `e.brooks.${tag}@vanguardretail.com`,
        phone: '+1 (312) 555-4812',
        company: 'Vanguard Retail Group',
        industry: 'Omnichannel Commerce',
        category: 'Mid-Market',
        segment: 'Mid-Market',
        lifetimeValue: 38200,
        satisfactionScore: 4.6,
        assignedTo: repId,
        address: '200 W Madison St, Chicago, IL',
        notes: 'Adopting automated customer follow-up cadence.',
      },
      {
        name: 'Olivia Navarro',
        email: `o.navarro.${tag}@pulsehealth.org`,
        phone: '+1 (512) 555-7094',
        company: 'Pulse Health Tech',
        industry: 'Healthcare IT',
        category: 'SMB',
        segment: 'SMB Growth',
        lifetimeValue: 21400,
        satisfactionScore: 4.7,
        assignedTo: repId,
        address: '500 Congress Ave, Austin, TX',
        notes: 'High NPS score; evaluating predictive lead scoring.',
      },
    ]);
  }

  if (leadCount === 0) {
    await Lead.create([
      {
        name: 'Liam Carter',
        email: `l.carter.${tag}@nimbusdata.io`,
        phone: '+1 (650) 555-8210',
        company: 'Nimbus Data Labs',
        jobTitle: 'VP of Revenue',
        enquirySubject: 'Enterprise CRM Pipeline Deployment',
        serviceInterest: 'Enterprise Suite',
        source: 'Website',
        status: 'Qualified',
        priority: 'High',
        assignedTo: repId,
        expectedValue: 46000,
        score: 90,
        notes: 'Requested architecture walkthrough and SLA comparison.',
      },
      {
        name: 'Ava Patel',
        email: `a.patel.${tag}@finscale.com`,
        phone: '+1 (212) 555-6490',
        company: 'FinScale Advisory',
        jobTitle: 'Head of Commercial Ops',
        enquirySubject: 'Multi-Team Pipeline Rollout',
        serviceInterest: 'Sales Pipeline & Forecasting',
        source: 'Referral',
        status: 'Contacted',
        priority: 'High',
        assignedTo: repId,
        expectedValue: 34000,
        score: 84,
        notes: 'Discovery call completed cleanly.',
      },
      {
        name: 'Noah Mitchell',
        email: `n.mitchell.${tag}@kineticmfg.com`,
        phone: '+1 (305) 555-9941',
        company: 'Kinetic Manufacturing',
        jobTitle: 'Director of Sales',
        enquirySubject: 'Field Sales CRM Enablement',
        serviceInterest: 'CRM Pro License',
        source: 'Social Media',
        status: 'New',
        priority: 'Medium',
        assignedTo: repId,
        expectedValue: 24500,
        score: 72,
        notes: 'Downloaded Enterprise CRM Migration Guide.',
      },
      {
        name: 'Zoe Hernandez',
        email: `z.hernandez.${tag}@horizoncloud.io`,
        phone: '+1 (415) 555-1102',
        company: 'Horizon Cloud Corp',
        jobTitle: 'Operations Lead',
        enquirySubject: 'Regional Seat Expansion',
        serviceInterest: 'Enterprise Add-on',
        source: 'Email',
        status: 'Converted',
        priority: 'Low',
        assignedTo: repId,
        expectedValue: 28000,
        score: 94,
        notes: 'Converted successfully into active customer deal.',
      },
    ]);
  }

  if (dealCount === 0) {
    const repCust = await Customer.findOne({ assignedTo: repId });
    await Deal.create([
      {
        title: `Horizon Cloud — Annual Seat Expansion`,
        company: 'Horizon Cloud Corp',
        customerId: repCust?._id || null,
        assignedTo: repId,
        value: 42000,
        stage: 'Negotiation',
        probability: 80,
        expectedCloseDate: '2026-12-20',
        notes: 'Final legal redlines under review.',
      },
      {
        title: `Nimbus Data Labs — Enterprise Suite`,
        company: 'Nimbus Data Labs',
        customerId: repCust?._id || null,
        assignedTo: repId,
        value: 46000,
        stage: 'Proposal',
        probability: 60,
        expectedCloseDate: '2026-12-24',
        notes: 'Proposal shared with procurement committee.',
      },
      {
        title: `FinScale Advisory — Sales Pipeline`,
        company: 'FinScale Advisory',
        customerId: repCust?._id || null,
        assignedTo: repId,
        value: 34000,
        stage: 'Qualified',
        probability: 35,
        expectedCloseDate: '2026-12-29',
        notes: 'Technical fit confirmed.',
      },
      {
        title: `Kinetic Manufacturing — CRM Pilot`,
        company: 'Kinetic Manufacturing',
        customerId: repCust?._id || null,
        assignedTo: repId,
        value: 24500,
        stage: 'New Lead',
        probability: 15,
        expectedCloseDate: '2027-01-10',
        notes: 'Initial scoping workshop scheduled.',
      },
      {
        title: `Vanguard Retail — Q4 Omnichannel Rollout`,
        company: 'Vanguard Retail Group',
        customerId: repCust?._id || null,
        assignedTo: repId,
        value: 38200,
        stage: 'Won',
        probability: 100,
        expectedCloseDate: '2026-12-03',
        wonLostReason: 'Strong ROI alignment with automated follow-ups.',
      },
    ]);
  }

  if (taskCount === 0) {
    await Task.create([
      {
        title: `Send final SLA deck to Horizon Cloud (${repUser.name})`,
        type: 'Follow-up',
        dueDate: '2026-12-09',
        dueTime: '11:00',
        priority: 'High',
        status: 'Pending',
        assignedTo: repId,
        relatedType: 'Deal',
        relatedName: 'Horizon Cloud — Annual Seat Expansion',
      },
      {
        title: `Proposal Review Call — Nimbus Data Labs (${tag})`,
        type: 'Call',
        dueDate: '2026-12-10',
        dueTime: '14:30',
        priority: 'High',
        status: 'Pending',
        assignedTo: repId,
        relatedType: 'Lead',
        relatedName: 'Liam Carter',
      },
      {
        title: `Update Q4 renewal forecast notes (${tag})`,
        type: 'Reminder',
        dueDate: '2026-12-07',
        dueTime: '17:00',
        priority: 'Medium',
        status: 'Overdue',
        assignedTo: repId,
        relatedType: 'Customer',
        relatedName: 'Vanguard Retail Group',
      },
      {
        title: `Completed Vanguard Retail onboarding kickoff (${tag})`,
        type: 'Meeting',
        dueDate: '2026-12-04',
        dueTime: '10:00',
        priority: 'Low',
        status: 'Completed',
        assignedTo: repId,
        relatedType: 'Customer',
        relatedName: 'Vanguard Retail Group',
      },
    ]);
  }

  if (ticketCount === 0) {
    const count = await Ticket.countDocuments();
    await Ticket.create([
      {
        ticketNumber: `NX-${2100 + count + 1}`,
        subject: 'Custom Territory Rule Mapping Request',
        category: 'Configuration',
        description: 'Requesting territory routing setup for Enterprise inbound leads.',
        customerName: 'Horizon Cloud Corp',
        priority: 'High',
        status: 'Open',
        assignedTo: repId,
      },
      {
        ticketNumber: `NX-${2100 + count + 2}`,
        subject: 'SSO Metadata Refresh Assistance',
        category: 'Authentication & SSO',
        description: 'Validating SAML assertion attributes for sandbox tenant.',
        customerName: 'Vanguard Retail Group',
        priority: 'Medium',
        status: 'In Progress',
        assignedTo: repId,
        resolutionNotes: 'Shared sandbox verification checklist.',
      },
    ]);
  }

  if (notifCount === 0) {
    await Notification.create([
      {
        recipientType: 'staff',
        recipientUserId: repId,
        category: 'Leads',
        title: 'Assigned High-Priority Leads Ready',
        message: 'Liam Carter (Nimbus Data Labs) & Ava Patel (FinScale) are assigned to your queue.',
        link: '/leads',
      },
      {
        recipientType: 'staff',
        recipientUserId: repId,
        category: 'Deals',
        title: 'Deal Closing This Month',
        message: 'Horizon Cloud — Annual Seat Expansion ($42,000) is in Negotiation.',
        link: '/pipeline',
      },
      {
        recipientType: 'staff',
        recipientUserId: repId,
        category: 'Tasks',
        title: 'Upcoming Follow-up Reminder',
        message: 'Send final SLA deck to Horizon Cloud at 11:00 AM.',
        link: '/followups',
      },
    ]);
  }
}
