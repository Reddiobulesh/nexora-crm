export function resolveNotificationRoute(item, isCustomerPortal = false) {
  const rawLink = String(item?.link || '').trim();
  if (rawLink && rawLink.startsWith('/')) {
    if (isCustomerPortal && rawLink.startsWith('/portal')) return rawLink;
    if (!isCustomerPortal && !rawLink.startsWith('/portal')) return rawLink;
  }

  const cat = String(item?.category || '').toLowerCase();
  const title = String(item?.title || '').toLowerCase();

  if (isCustomerPortal) {
    if (cat.includes('enquir') || title.includes('enquir')) return '/portal/enquiries';
    if (cat.includes('deal') || title.includes('deal') || title.includes('proposal')) {
      return '/portal/deals';
    }
    if (cat.includes('appoint') || cat.includes('task') || title.includes('appointment')) {
      return '/portal/appointments';
    }
    if (cat.includes('support') || cat.includes('ticket') || title.includes('ticket')) {
      return '/portal/tickets';
    }
    if (cat.includes('announce') || title.includes('announcement')) {
      return '/portal/announcements';
    }
    if (cat.includes('doc')) return '/portal/documents';
    if (cat.includes('welcome') || title.includes('profile')) return '/portal/profile';
    return '/portal/notifications';
  }

  if (cat.includes('approval') || title.includes('approval')) return '/employees';
  if (cat.includes('announce') || title.includes('announcement')) return '/announcements';
  if (cat.includes('lead') || title.includes('lead') || title.includes('enquir')) {
    return '/leads';
  }
  if (cat.includes('customer')) return '/customers';
  if (cat.includes('deal') || title.includes('deal')) return '/deals';
  if (cat.includes('task') || cat.includes('follow') || cat.includes('appoint')) {
    return '/followups';
  }
  if (cat.includes('campaign') || title.includes('campaign')) return '/campaigns';
  if (cat.includes('support') || cat.includes('ticket')) return '/support';
  return '/notifications';
}
