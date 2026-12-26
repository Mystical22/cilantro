/**
 * Emails a message from Cilantro's profile page to whoever owns this script.
 * Lives at script.google.com, deployed as a web app that runs as "Me" and is open to "Anyone".
 */
function doPost(e) {
  const { message = '', email = '', website = '' } = e.parameter
  const text = message.trim().slice(0, 4000)
  // Only a bot fills in the website box.
  if (!text || website) return ContentService.createTextOutput('skipped')

  const mail = { to: Session.getEffectiveUser().getEmail(), subject: 'Cilantro bug', body: text }
  if (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    mail.replyTo = email
    mail.body += `\n\nReply to: ${email}`
  }
  MailApp.sendEmail(mail)
  return ContentService.createTextOutput('sent')
}
