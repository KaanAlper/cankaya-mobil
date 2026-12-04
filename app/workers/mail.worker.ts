// Posta işçisi: JavaMail ağ çağrıları ana iş parçacığını kilitlemesin diye burada çalışır.
// Sunucu: student.cankaya.edu.tr — IMAP 993 (TLS), SMTP 465 (TLS); kullanıcı adı c + öğrenci no (20 → c).
import '@nativescript/core/globals';
declare const javax: any, java: any, com: any;

const HOST = 'student.cankaya.edu.tr';
// Java dizileri JS dizisi değildir (filter/map yok): önce çevrilir. Java'ya giden dizi de türüyle oluşturulur.
const jsArr = (j: any) => { const o: any[] = []; if (j) for (let i = 0; i < j.length; i++) o.push(j[i]); return o; };
const msgArr = (m: any) => { const a = (Array as any).create('javax.mail.Message', 1); a[0] = m; return a; };
let session: any = null, store: any = null, creds: { user: string; pass: string } | null = null;

function getSession() {
  if (session) return session;
  const p = new java.util.Properties();
  const put = (k: string, v: string) => p.put(k, v);
  put('mail.store.protocol', 'imaps'); put('mail.imaps.host', HOST); put('mail.imaps.port', '993');
  put('mail.imaps.ssl.checkserveridentity', 'true'); put('mail.imaps.connectiontimeout', '10000'); put('mail.imaps.timeout', '20000');
  put('mail.smtps.host', HOST); put('mail.smtps.port', '465'); put('mail.smtps.auth', 'true');
  put('mail.smtps.ssl.checkserveridentity', 'true'); put('mail.smtps.connectiontimeout', '10000'); put('mail.smtps.timeout', '20000');
  session = javax.mail.Session.getInstance(p);
  return session;
}
function getStore() {
  if (store && store.isConnected()) return store;
  store = getSession().getStore('imaps');
  store.connect(HOST, creds!.user, creds!.pass);
  return store;
}
function openFolder(name: string, rw = false) {
  const f = getStore().getFolder(name);
  f.open(rw ? javax.mail.Folder.READ_WRITE : javax.mail.Folder.READ_ONLY);
  return f;
}
const addr = (a: any) => (a ? { name: a.getPersonal ? a.getPersonal() || a.getAddress() : String(a), email: a.getAddress ? a.getAddress() : String(a) } : { name: '', email: '' });
function summary(f: any, m: any) {
  const F = javax.mail.Flags.Flag;
  const from = m.getFrom(); const to = m.getRecipients(javax.mail.Message.RecipientType.TO);
  const ct = String(m.getContentType() || '').toLowerCase();
  return {
    uid: Number(f.getUID(m)), subject: m.getSubject() || '', from: addr(from && from[0]), to: addr(to && to[0]),
    date: (m.getReceivedDate() || m.getSentDate())?.getTime() || 0,
    unread: !m.isSet(F.SEEN), flagged: m.isSet(F.FLAGGED), att: ct.includes('multipart/mixed'),
  };
}
function bodyText(part: any): string {
  if (part.isMimeType('text/plain')) return String(part.getContent());
  if (part.isMimeType('text/html')) return String(part.getContent()).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
  if (part.isMimeType('multipart/*')) {
    const mp = part.getContent(); let html = '';
    for (let i = 0; i < mp.getCount(); i++) {
      const p = mp.getBodyPart(i);
      if (p.isMimeType('text/plain') && !p.getDisposition()) return String(p.getContent());
      if (!html && (p.isMimeType('text/html') || p.isMimeType('multipart/*'))) html = bodyText(p);
    }
    return html;
  }
  return '';
}

const handlers: Record<string, (a: any) => any> = {
  login(a) { creds = { user: a.user, pass: a.pass }; store = null; getStore(); return true; },
  folders() {
    return jsArr(getStore().getDefaultFolder().list('*')).filter((f: any) => (f.getType() & javax.mail.Folder.HOLDS_MESSAGES) !== 0)
      .map((f: any) => ({ path: f.getFullName(), total: f.getMessageCount(), unread: f.getUnreadMessageCount() }));
  },
  list(a) {
    const f = openFolder(a.folder);
    try {
      const total = f.getMessageCount(); const end = total - (a.offset || 0); if (end < 1) return { total, unread: f.getUnreadMessageCount(), items: [] };
      const msgs = f.getMessages(Math.max(1, end - (a.limit || 40) + 1), end);
      const fp = new javax.mail.FetchProfile(); fp.add(javax.mail.FetchProfile.Item.ENVELOPE); fp.add(javax.mail.FetchProfile.Item.FLAGS); fp.add(javax.mail.FetchProfile.Item.CONTENT_INFO); fp.add(javax.mail.UIDFolder.FetchProfileItem.UID);
      f.fetch(msgs, fp);
      const items = []; for (let i = 0; i < msgs.length; i++) items.push(summary(f, msgs[i]));
      items.sort((x, y) => y.date - x.date);
      return { total, unread: f.getUnreadMessageCount(), items };
    } finally { f.close(false); }
  },
  flagged(a) {
    const f = openFolder('INBOX');
    try {
      const found = f.search(new javax.mail.search.FlagTerm(new javax.mail.Flags(javax.mail.Flags.Flag.FLAGGED), true));
      const items = []; for (let i = 0; i < found.length; i++) items.push({ ...summary(f, found[i]), folder: 'INBOX' });
      return { total: items.length, unread: 0, items: items.sort((x, y) => y.date - x.date) };
    } finally { f.close(false); }
  },
  read(a) {
    const f = openFolder(a.folder, true);
    try {
      const m = f.getMessageByUID(a.uid); if (!m) throw new Error('not_found'); // ekranda mail.notFound olarak çevrilir
      const text = bodyText(m);
      if (!m.isSet(javax.mail.Flags.Flag.SEEN)) m.setFlag(javax.mail.Flags.Flag.SEEN, true);
      const to = m.getRecipients(javax.mail.Message.RecipientType.TO) || []; const cc = m.getRecipients(javax.mail.Message.RecipientType.CC) || [];
      const list = (x: any) => { const o = []; for (let i = 0; i < x.length; i++) o.push(addr(x[i]).email); return o; };
      return { ...summary(f, m), text, toAll: list(to), cc: list(cc) };
    } finally { f.close(false); }
  },
  flag(a) {
    const f = openFolder(a.folder, true);
    try { const m = f.getMessageByUID(a.uid); m.setFlag(a.which === 'seen' ? javax.mail.Flags.Flag.SEEN : javax.mail.Flags.Flag.FLAGGED, a.value); return true; } finally { f.close(false); }
  },
  move(a) {
    const f = openFolder(a.folder, true);
    try {
      const m = f.getMessageByUID(a.uid); let target = getStore().getFolder(a.target);
      if (!target.exists()) target.create(javax.mail.Folder.HOLDS_MESSAGES);
      f.moveMessages(msgArr(m), target); return true;
    } finally { f.close(true); }
  },
  send(a) {
    const s = getSession(); const msg = new javax.mail.internet.MimeMessage(s);
    msg.setFrom(new javax.mail.internet.InternetAddress(`${creds!.user}@student.cankaya.edu.tr`, a.fromName || '', 'UTF-8'));
    const rcpt = (t: any, v: string) => { if (v && v.trim()) msg.setRecipients(t, javax.mail.internet.InternetAddress.parse(v.replace(/;/g, ','))); };
    rcpt(javax.mail.Message.RecipientType.TO, a.to); rcpt(javax.mail.Message.RecipientType.CC, a.cc); rcpt(javax.mail.Message.RecipientType.BCC, a.bcc);
    msg.setSubject(a.subject || '', 'UTF-8'); msg.setText(a.body || '', 'UTF-8'); msg.setSentDate(new java.util.Date());
    const t = s.getTransport('smtps'); t.connect(HOST, 465, creds!.user, creds!.pass);
    try { t.sendMessage(msg, msg.getAllRecipients()); } finally { t.close(); }
    // Gönderilenin kopyası Sent'e: webmail'de de görünsün.
    try { const sent = openFolder('Sent', true); msg.setFlag(javax.mail.Flags.Flag.SEEN, true); sent.appendMessages(msgArr(msg)); sent.close(false); } catch (e) {}
    return true;
  },
  saveDraft(a) {
    const s = getSession(); const msg = new javax.mail.internet.MimeMessage(s);
    msg.setFrom(new javax.mail.internet.InternetAddress(`${creds!.user}@student.cankaya.edu.tr`));
    if (a.to && a.to.trim()) msg.setRecipients(javax.mail.Message.RecipientType.TO, javax.mail.internet.InternetAddress.parse(a.to.replace(/;/g, ','), false));
    msg.setSubject(a.subject || '', 'UTF-8'); msg.setText(a.body || '', 'UTF-8'); msg.setFlag(javax.mail.Flags.Flag.DRAFT, true);
    const d = openFolder('Drafts', true); try { d.appendMessages(msgArr(msg)); } finally { d.close(false); }
    return true;
  },
};

(self as any).onmessage = (e: any) => {
  const { id, cmd, args } = e.data;
  try { (self as any).postMessage({ id, ok: true, data: handlers[cmd](args || {}) }); }
  catch (err: any) { (self as any).postMessage({ id, ok: false, error: String(err?.getMessage ? err.getMessage() : err?.message || err) }); }
};
