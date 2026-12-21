// Letter types: greeting, closing and a short writing tip for each.
// Shared by the homepage (index.html) and the builder (builder/index.html).
const LETTER_TYPES = [
  {
    id: 'formal',
    name: 'Formal / business',
    greeting: 'Dear Mr. [Surname],',
    closing: 'Yours sincerely,',
    body: 'I am writing to...',
    tone: 'Polite and direct. State the purpose in the first paragraph. Avoid contractions and slang.'
  },
  {
    id: 'job',
    name: 'Job application (cover letter)',
    greeting: 'Dear Hiring Manager,',
    closing: 'Kind regards,',
    body: 'I am writing to apply for the [position] role at [company]...',
    tone: 'Confident and specific. Name the role and one or two achievements that match it.'
  },
  {
    id: 'resignation',
    name: 'Resignation',
    greeting: 'Dear [Manager name],',
    closing: 'Sincerely,',
    body: 'Please accept this letter as formal notice of my resignation from my position as [title], effective [date].',
    tone: 'Short and positive. State your last working day and thank the team.'
  },
  {
    id: 'request',
    name: 'Request',
    greeting: 'Dear [Name or Department],',
    closing: 'Yours faithfully,',
    body: 'I am writing to request...',
    tone: 'Say exactly what you need, by when, and why. Make it easy to say yes.'
  },
  {
    id: 'complaint',
    name: 'Complaint',
    greeting: 'Dear [Name or Customer Service Team],',
    closing: 'Yours faithfully,',
    body: 'I am writing to raise a concern about...',
    tone: 'Factual and calm. Give dates, reference numbers and the outcome you want.'
  },
  {
    id: 'thanks',
    name: 'Thank-you',
    greeting: 'Dear [Name],',
    closing: 'With thanks,',
    body: 'Thank you for...',
    tone: 'Warm and specific. Say exactly what you are thankful for and what it meant to you.'
  },
  {
    id: 'apology',
    name: 'Apology',
    greeting: 'Dear [Name],',
    closing: 'Sincerely,',
    body: 'I am writing to apologise for...',
    tone: 'Own the problem without making excuses, then say what you will do to put it right.'
  },
  {
    id: 'recommendation',
    name: 'Recommendation',
    greeting: 'To Whom It May Concern,',
    closing: 'Sincerely,',
    body: 'I am pleased to recommend [name] for...',
    tone: 'Say how you know the person and back up praise with concrete examples.'
  },
  {
    id: 'invitation',
    name: 'Invitation',
    greeting: 'Dear [Name],',
    closing: 'We look forward to seeing you,',
    body: 'You are warmly invited to [event] on [date] at [time] in [place].',
    tone: 'Include the date, time, place and whether the guest should reply (RSVP).'
  },
  {
    id: 'personal',
    name: 'Personal / informal',
    greeting: 'Dear [Name],',
    closing: 'Warm regards,',
    body: 'Hope you are doing well. I wanted to write...',
    tone: 'Relaxed and personal. Write the way you would talk to them.'
  }
];

// More letter types.
LETTER_TYPES.push(
  { id: 'leave', name: 'Leave request', greeting: 'Dear [Manager name],', closing: 'Yours sincerely,', body: 'I would like to request [type of leave] from [start date] to [end date]...', tone: 'Give the dates, the reason in one line, and how your work will be covered.' },
  { id: 'permission', name: 'Permission or approval request', greeting: 'Dear [Name or Committee],', closing: 'Yours faithfully,', body: 'I am writing to ask for permission to [activity] on [date] at [place]...', tone: 'Say what, when, where and who. Show the benefit and how risks are handled.' },
  { id: 'sponsorship', name: 'Sponsorship or funding request', greeting: 'Dear [Name or Partnerships Team],', closing: 'Yours sincerely,', body: 'On behalf of [organisation], I am writing to invite [company] to support [event or project]...', tone: 'Lead with what the sponsor gains. Be specific about the amount, the audience and the benefits.' },
  { id: 'appeal', name: 'Appeal or reconsideration', greeting: 'Dear [Name or Appeals Committee],', closing: 'Yours sincerely,', body: 'I am writing to appeal the decision dated [date] about [matter]...', tone: 'Respectful and evidence-based. Name the decision, the reason you disagree, and the outcome you ask for.' },
  { id: 'refund', name: 'Refund or cancellation', greeting: 'Dear [Name or Customer Service Team],', closing: 'Yours faithfully,', body: 'I would like to [cancel / request a refund for] order [number], placed on [date]...', tone: 'Short and factual. Give the order details, the reason, and the refund method you want.' },
  { id: 'followup', name: 'Follow-up after a meeting or interview', greeting: 'Dear [Name],', closing: 'Kind regards,', body: 'Thank you for taking the time to meet me on [date]...', tone: 'Send within a day or two. Thank them, recall one point from the conversation, and state the next step.' },
  { id: 'acceptance', name: 'Job offer acceptance', greeting: 'Dear [Name],', closing: 'Yours sincerely,', body: 'Thank you for offering me the position of [title]. I am pleased to accept...', tone: 'Warm and clear. Confirm the title, salary, start date and any conditions in writing.' },
  { id: 'decline', name: 'Declining an offer or invitation', greeting: 'Dear [Name],', closing: 'Kind regards,', body: 'Thank you for [the offer / the invitation]. After careful thought, I must decline...', tone: 'Thank them first, decline clearly, and keep the door open. A short reason is enough.' },
  { id: 'condolence', name: 'Condolence', greeting: 'Dear [Name],', closing: 'With deepest sympathy,', body: 'I was so sorry to hear of the passing of [name]...', tone: 'Simple and sincere. Share a memory if you have one. Do not try to fix or explain the loss.' },
  { id: 'congratulations', name: 'Congratulations', greeting: 'Dear [Name],', closing: 'With warm congratulations,', body: 'Congratulations on [achievement]!...', tone: 'Specific and warm. Say what impressed you, then wish them well.' },
  { id: 'introduction', name: 'Introduction or cold outreach', greeting: 'Dear [Name],', closing: 'Kind regards,', body: 'My name is [name], and I am [role] at [organisation]. I am writing because...', tone: 'Short. Say who you are, why them, and one easy next step.' },
  { id: 'reminder', name: 'Payment or deadline reminder', greeting: 'Dear [Name],', closing: 'Yours sincerely,', body: 'This is a reminder that [invoice / item] dated [date] is still outstanding...', tone: 'Polite first, firmer later. State the amount, the due date and what happens next.' },
  { id: 'partnership', name: 'Partnership or collaboration proposal', greeting: 'Dear [Name],', closing: 'Yours sincerely,', body: 'I am writing to propose a collaboration between [your organisation] and [their organisation]...', tone: 'Show the shared goal, what each side brings, and a small first step.' }
);

// Writing guides: what each letter is for, how to build it paragraph by paragraph, and what to avoid.
// Phrases are examples to adapt, written in neutral wording.
const LETTER_GUIDES = {
  formal: {
    when: 'Any official or business matter where you have no personal relationship with the reader.',
    length: 'One page, three to four short paragraphs.', format: 'Block, with subject line.',
    steps: ['Paragraph 1: the purpose in one or two sentences.', 'Paragraph 2: the facts the reader needs (dates, reference numbers, background).', 'Paragraph 3: what you want them to do, and by when.', 'Closing line: thanks and how to reach you.'],
    dos: ['Use "Dear Mr./Ms. Surname" if you know the name, and end "Yours sincerely".', 'Add a subject line so the letter can be filed.', 'List enclosures at the bottom.'],
    donts: ['Contractions, slang and exclamation marks.', 'Long background before the purpose.', '"Yours faithfully" when you used a name.'],
    phrases: ['I am writing to inform you that...', 'I would be grateful if you could...', 'Please find enclosed...']
  },
  job: {
    when: 'Applying for a job, internship or placement, sent with a CV.', length: 'One page, three or four paragraphs.', format: 'Block, with a subject line giving the job title and reference.',
    steps: ['Paragraph 1: the role you are applying for, where you saw it, and one line on who you are.', 'Paragraph 2: your strongest match to the requirements, with one concrete result.', 'Paragraph 3: why this organisation, in specific terms.', 'Closing: availability and a request for an interview.'],
    dos: ['Name the person and the role.', 'Use numbers where you can (people led, hours saved, scores).', 'Mirror two or three key words from the advert.'],
    donts: ['Repeating the CV line by line.', 'Generic openings like "I am a hard-working person".', 'Typing the wrong company name from an earlier letter.']
  },
  resignation: {
    when: 'Formally leaving a job, committee or role.', length: 'Half a page.', format: 'Block.',
    steps: ['Paragraph 1: state that you are resigning, the post, and your last working day.', 'Paragraph 2: thanks, and one positive thing about the time there.', 'Paragraph 3: offer to help with the handover.'],
    dos: ['Check your contract for the notice period.', 'Keep it brief and positive.', 'Keep a copy.'],
    donts: ['Complaints or blame.', 'Leaving the date out.', 'Sending it only by chat or message.'],
    phrases: ['Please accept this letter as formal notice of my resignation...', 'My last working day will be...', 'I will help to hand over my work.']
  },
  request: {
    when: 'Asking an organisation or person for information, a document, a favour or an action.', length: 'Half to one page.', format: 'Block, with subject line.',
    steps: ['Paragraph 1: exactly what you are asking for.', 'Paragraph 2: why, and any background that makes it easy to approve.', 'Paragraph 3: the date you need it by and how to reply.'],
    dos: ['Make one clear request per letter.', 'Offer to provide anything missing.', 'Thank them in advance, once.'],
    donts: ['Hiding the request in the last paragraph.', 'Demanding in a rude tone.', 'Vague deadlines such as "soon".']
  },
  complaint: {
    when: 'Reporting poor service, a faulty product or a wrong decision and asking for a fix.', length: 'One page.', format: 'Block, with subject line and reference number.',
    steps: ['Paragraph 1: what happened, with date and reference number.', 'Paragraph 2: the effect it had on you, in facts.', 'Paragraph 3: what you want done, and the date you expect a reply.', 'Mention enclosures: receipts, photos, earlier emails.'],
    dos: ['Keep to facts and dates.', 'State the outcome you want (refund, repair, apology).', 'Keep copies of everything.'],
    donts: ['Insults or threats.', 'Writing several complaints in one letter.', 'Leaving out your account or order number.'],
    phrases: ['I am writing to raise a concern about...', 'I would like this resolved by...', 'I enclose copies of...']
  },
  thanks: {
    when: 'Thanking someone for a gift, help, a reference, an interview or hospitality.', length: 'A few lines to half a page.', format: 'Block or modified block.',
    steps: ['Paragraph 1: thank them, and name exactly what for.', 'Paragraph 2: what it meant or what it made possible.', 'Closing line: look ahead (keep in touch, see you soon).'],
    dos: ['Be specific.', 'Send it within a week.', 'Handwrite the signature.'],
    donts: ['Starting with "I am writing to say thank you" every time.', 'Asking for another favour in the same letter.', 'Over-praising.']
  },
  apology: {
    when: 'Saying sorry for a mistake, a delay or a misunderstanding.', length: 'Half a page.', format: 'Block.',
    steps: ['Paragraph 1: say sorry and name what happened.', 'Paragraph 2: take responsibility without excuses, and show you understand the effect.', 'Paragraph 3: what you will do to fix it and prevent it again.'],
    dos: ['Say "I am sorry", not "I am sorry if".', 'Offer a concrete fix.', 'Keep it short.'],
    donts: ['Blaming others.', 'Long explanations.', 'Promises you cannot keep.']
  },
  recommendation: {
    when: 'Supporting someone for a job, course, scholarship or award.', length: 'One page.', format: 'Block, with the person and purpose in the subject line.',
    steps: ['Paragraph 1: who you are, how long and in what role you have known them.', 'Paragraph 2: two or three strengths, each with an example.', 'Paragraph 3: a clear statement of support, and your contact details.'],
    dos: ['Use real examples and results.', 'Compare to a group where fair ("among the top five of 60 students").', 'Sign with your title.'],
    donts: ['Empty praise.', 'Private details they did not agree to share.', 'Writing it without knowing the purpose.']
  },
  invitation: {
    when: 'Inviting people to an event, meeting, ceremony or programme.', length: 'Half a page.', format: 'Block or modified block.',
    steps: ['Paragraph 1: the invitation and the occasion.', 'Paragraph 2: date, time, place, dress code, and what to bring.', 'Paragraph 3: how and by when to reply (RSVP), and a contact.'],
    dos: ['Put date, time and place where they are easy to find.', 'Give a reply date.', 'Add a map link or parking note if needed.'],
    donts: ['Missing details like the end time.', 'Sending without a contact.', 'Crowding extra programme details into the body.']
  },
  personal: {
    when: 'Writing to a friend or family member.', length: 'As long as you like.', format: 'Block or modified block, no subject line.',
    steps: ['Paragraph 1: greeting and the news you are most excited about.', 'Middle: stories, questions and their news.', 'Closing: plans, wishes, and a warm sign-off.'],
    dos: ['Write in your own voice.', 'Ask them questions.', 'Handwrite it if you can.'],
    donts: ['Copying formal phrases.', 'Writing only about yourself.', 'Forgetting the date.']
  },
  leave: {
    when: 'Asking your employer, school or lecturer for time off.', length: 'Half a page.', format: 'Block, with subject line "Leave request: [dates]".',
    steps: ['Paragraph 1: the type of leave and exact dates.', 'Paragraph 2: a short reason (no private detail needed).', 'Paragraph 3: how your work or classes will be covered, and your contact if urgent.'],
    dos: ['Ask early.', 'Give the first and last day, and the day you return.', 'Attach proof (medical certificate, invitation) if the rules need it.'],
    donts: ['Assuming approval before it comes.', 'Leaving out the handover.', 'Long personal explanations.'],
    phrases: ['I would like to request... from... to...', 'During my absence, [name] will cover...', 'I will return on...']
  },
  permission: {
    when: 'Asking a school, department, committee or landlord for permission to hold an activity or use a space.', length: 'One page.', format: 'Block, with subject line naming the activity and date.',
    steps: ['Paragraph 1: the activity, date, time and place.', 'Paragraph 2: purpose and who takes part (numbers, ages, organisers).', 'Paragraph 3: safety, supervision and cost arrangements.', 'Closing: ask for a written reply by a date.'],
    dos: ['Name the person responsible.', 'Attach the programme or budget.', 'Say who else has already agreed.'],
    donts: ['Sending it too close to the date.', 'Leaving out risks.', 'Asking several things in one letter.']
  },
  sponsorship: {
    when: 'Asking a company or person to fund or support an event or project.', length: 'One page plus a proposal attached.', format: 'Block, with letterhead and logo.',
    steps: ['Paragraph 1: who you are and the event in one sentence.', 'Paragraph 2: audience, size and date, with numbers.', 'Paragraph 3: the amount you ask for, and what the sponsor receives for each level.', 'Closing: offer a call or meeting, and give a reply date.'],
    dos: ['Research the company and say why them.', 'Put benefits to the sponsor before your needs.', 'Attach the proposal and past results.'],
    donts: ['Mass-mailing with the wrong company name.', 'Vague amounts.', 'Promising what you cannot deliver.'],
    phrases: ['We would be honoured to partner with...', 'In return, your logo will appear...', 'I would welcome a short call.']
  },
  appeal: {
    when: 'Asking for a decision (grade, scholarship, application, fine) to be reviewed.', length: 'One page.', format: 'Block, with the decision and reference in the subject line.',
    steps: ['Paragraph 1: the decision you appeal, its date and reference.', 'Paragraph 2: your grounds, one at a time, with evidence.', 'Paragraph 3: the outcome you ask for.', 'Closing: list your attachments and offer to meet.'],
    dos: ['Check the deadline and the rules for appeals.', 'Stay calm and factual.', 'Attach evidence.'],
    donts: ['Anger or personal attacks.', 'New claims you cannot prove.', 'Missing the deadline.']
  },
  refund: {
    when: 'Cancelling a purchase, booking or subscription and asking for money back.', length: 'Half a page.', format: 'Block, with order number in the subject line.',
    steps: ['Paragraph 1: what you want (cancel, refund) and the order details.', 'Paragraph 2: the reason, with reference to their policy if it helps.', 'Paragraph 3: how you want to be refunded, and by when.'],
    dos: ['Include order number, date and amount.', 'Quote the policy section if you know it.', 'Keep proof of delivery or payment.'],
    donts: ['Leaving out the order number.', 'Long stories.', 'Threats before you have asked politely.']
  },
  followup: {
    when: 'After an interview, a meeting or a first contact, to keep the conversation moving.', length: 'Short: three to five sentences.', format: 'Block; email style is fine.',
    steps: ['Paragraph 1: thanks, with the date and what you met about.', 'Paragraph 2: one detail you remember, and why it interests you.', 'Closing: the next step ("I look forward to hearing from you by...").'],
    dos: ['Send within 24 to 48 hours.', 'Spell names correctly.', 'Add anything useful you promised.'],
    donts: ['Pushing for an answer too early.', 'A copy-pasted message.', 'Long letters.']
  },
  acceptance: {
    when: 'Accepting a job, place or role you were offered.', length: 'Half a page.', format: 'Block, with subject line "Acceptance of offer: [title]".',
    steps: ['Paragraph 1: thanks and clear acceptance of the role.', 'Paragraph 2: confirm the key terms (start date, pay, location, conditions).', 'Paragraph 3: next steps you will take, such as documents or notice.'],
    dos: ['Confirm terms exactly as offered.', 'Reply by their deadline.', 'Keep a signed copy.'],
    donts: ['Raising new demands in the same letter.', 'Vague language ("I think I will join").', 'Accepting before you are sure.']
  },
  decline: {
    when: 'Saying no to a job offer, invitation, proposal or request.', length: 'Half a page.', format: 'Block.',
    steps: ['Paragraph 1: thanks for the offer or invitation.', 'Paragraph 2: a clear no, with a short reason if it helps.', 'Paragraph 3: wish them well, and keep the door open.'],
    dos: ['Decline quickly so they can move on.', 'Be kind and clear.', 'Suggest an alternative if you can.'],
    donts: ['Leaving them waiting.', 'Vague "maybe later" if you mean no.', 'Criticising them.']
  },
  condolence: {
    when: 'Offering sympathy after a death or serious loss.', length: 'Short: a few lines to half a page.', format: 'Personal. Handwritten is best.',
    steps: ['Paragraph 1: say you are sorry, and name the person who died.', 'Paragraph 2: a warm memory or quality you remember.', 'Closing: offer a specific kind of help and your thoughts.'],
    dos: ['Keep it simple and sincere.', 'Use the person\'s name.', 'Offer something specific (a meal, a call).'],
    donts: ['"At least..." or advice.', 'Long religious or philosophical statements unless you know they welcome them.', 'Asking how it happened.']
  },
  congratulations: {
    when: 'Celebrating a promotion, graduation, wedding, new baby or award.', length: 'A few lines to half a page.', format: 'Personal.',
    steps: ['Paragraph 1: congratulations, naming the achievement.', 'Paragraph 2: what impressed you or what you remember.', 'Closing: your good wishes for what comes next.'],
    dos: ['Be specific.', 'Write soon after the news.', 'Keep the focus on them.'],
    donts: ['Making it about yourself.', 'Comparing them with others.', 'Adding a request.']
  },
  introduction: {
    when: 'Contacting someone you have not met, to ask for advice, a chat or an opportunity.', length: 'Short: under 200 words.', format: 'Block, email style is fine.',
    steps: ['Paragraph 1: who you are in one sentence and how you found them.', 'Paragraph 2: why you are writing to them in particular.', 'Paragraph 3: one small, easy request (a 15-minute call, one question).'],
    dos: ['Mention a shared link or something they did.', 'Make the request easy to answer.', 'Attach nothing unless asked.'],
    donts: ['Asking for a job straight away.', 'Long life story.', 'Sending the same text to many people.']
  },
  reminder: {
    when: 'Chasing an unpaid invoice, a missed deadline or a document you are waiting for.', length: 'Half a page.', format: 'Block, with invoice or reference in the subject line.',
    steps: ['Paragraph 1: what is outstanding, with date, number and amount.', 'Paragraph 2: the due date that has passed, and how to pay or reply.', 'Paragraph 3: the new deadline and what you will do next if there is no reply.'],
    dos: ['Start politely.', 'Attach a copy of the invoice.', 'Keep a record of every reminder.'],
    donts: ['Threats in the first reminder.', 'Missing figures.', 'Vague deadlines.']
  },
  partnership: {
    when: 'Proposing a joint event, project or long-term cooperation between two organisations.', length: 'One page plus attachments.', format: 'Block, with letterhead.',
    steps: ['Paragraph 1: who you are and the idea in one sentence.', 'Paragraph 2: the shared goal and why it fits both sides.', 'Paragraph 3: what each side would do, and a small first step.', 'Closing: ask for a meeting and give a date range.'],
    dos: ['Show what they gain.', 'Suggest a small pilot.', 'Attach a one-page outline.'],
    donts: ['Asking for money in the first letter.', 'Vague ideas without a first step.', 'Long histories of your organisation.']
  }
};
