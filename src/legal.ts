/** The privacy policy and the terms. They must stay true for the version that is live. */
export type Block = string | string[] | { head: string[]; rows: string[][] }
export type LegalDoc = { title: string; intro: string; sections: { id: string; title: string; blocks: Block[] }[] }

export const updated = '29 December 2026'
export const issues = 'https://github.com/Dominion116/trill/issues'

const contact = `You can [open an issue on GitHub](${issues}) to ask a question. Issues are public, so please do not include a child’s name, a practice link or any health information.`

export const privacy: LegalDoc = {
  title: 'This is our privacy policy.',
  intro: 'Trill listens to children practise speech, so it is built to keep as little as possible. This policy says what it keeps, why, and for how long.',
  sections: [
    { id: 'short', title: 'These are the main points.', blocks: [[
      'Trill asks for a nickname, and for nothing else about a child.',
      'A recording of a clear word is never saved.',
      'A recording that goes wrong is kept only until the therapist has heard it, and for 30 days at most.',
      'If nobody saves the practice, everything is deleted a day after it was last used.',
      'We do not sell personal information, show advertising or use analytics.',
      'We have opted out of letting Deepgram use recordings to train its models.',
    ]] },
    { id: 'who', title: 'Two parties look after the information.', blocks: [
      'Trill was made by Oyewale Dominion, who runs this website.',
      'If a child starts without a therapist, the parent or guardian decides whether they use Trill.',
      'If a therapist creates a practice, the therapist decides which children use it. The therapist is responsible for asking a parent or guardian for permission first, and for answering questions about a child’s information.',
    ] },
    { id: 'what', title: 'This is everything that Trill keeps.', blocks: [
      { head: ['What', 'Why', 'How long'], rows: [
        ['A nickname', 'Parents and therapists need to tell children apart.', 'Until the therapist removes the child.'],
        ['Sounds, word lists and notes', 'The therapist uses them to plan practice.', 'Until the therapist changes them or removes the child.'],
        ['Scores, and the word that was heard', 'They show how practice is going.', 'Until the therapist removes the child.'],
        ['Recordings of words that went wrong', 'The therapist listens to them.', 'One minute after they are marked as heard, or 30 days.'],
        ['The practice’s name, time zone and a scrambled passcode', 'The therapist needs to sign in and get reports on the right day.', 'Until the therapist asks us to delete them.'],
      ] },
      'A child can start without a therapist. Trill then makes a practice for that device, and deletes all of it a day after it was last used. Anyone who uses that device can open the practice, and can keep it by giving it a name and a passcode. The times in the table then apply.',
      'Backups of the server are made before some updates, and they can hold information that was deleted afterwards. We delete each backup once the update is known to work, and we never keep one for more than 30 days.',
      'An adult who uses the voice check page adds words and scores to a test file. Those recordings are not saved.',
    ] },
    { id: 'others', title: 'These companies receive some information.', blocks: [
      { head: ['Company', 'What it receives', 'Why'], rows: [
        ['Fly.io', 'Everything in the table above, and your IP address when you visit', 'It runs the server that Trill lives on.'],
        ['Cloudflare', 'Everything that you send or open at trillspeech.pages.dev, and your IP address', 'It runs our second web address and passes each request to Fly.io. We do not store anything there.'],
        ['Deepgram', 'Each recording, and the text of each line that Trill reads aloud, without a name', 'It turns speech into text and gives Trill its voice.'],
        ['Box', 'Weekly reports, with a nickname, scores and the therapist’s note', 'It keeps the reports. The Box account belongs to the person who runs this website.'],
      ] },
      'Deepgram keeps opted-out recordings [only for as long as it needs to process them](https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program).',
      'These companies may handle information in other countries, including the United States.',
      'If Trill’s voice cannot be played, your browser reads the line with its own voice. Some browsers send that text to the company that makes them. The text never includes a name or a recording.',
    ] },
    { id: 'cookies', title: 'Trill uses one cookie.', blocks: [
      'The cookie is called “trill”. It keeps a practice open on this device for up to 30 days. Trill cannot do that without it, so there is nothing to accept or refuse. It is set only when a child types a nickname, or when a therapist creates a practice or signs in.',
      'Your browser also remembers two things for Trill. One is that you have closed the cookie notice. The other is the link of the last child who practised on this device, so that a parent can open that child’s week. Both stay in your browser until you clear them, so please clear the browser’s data after using a shared computer.',
      'Opening a link from a therapist does not set a cookie.',
    ] },
    { id: 'links', title: 'Practice links work like keys.', blocks: [
      'Anyone who has a practice link can open that child’s session, and anyone who has a summary link can see that child’s scores. Neither link plays recordings. Please share them only with people who look after the child. If a link reaches the wrong person, the therapist can remove the child and add them again to make new links.',
    ] },
    { id: 'choices', title: 'You can ask to see or delete information.', blocks: [
      'If you are a parent or guardian, ask your child’s therapist. They can show you what Trill holds, and they can delete all of it at once by removing the child. If there is no therapist, choose “I’m a therapist” on the device that your child used, open the child’s page and remove the child there.',
      'Reports that are already in Box stay there until we delete them by hand, because Trill has no way to delete files in Box.',
      'Depending on where you live, the law may give you more rights, such as the right to complain to a data protection authority.',
      contact,
    ] },
    { id: 'changes', title: 'We will update this page when Trill changes.', blocks: [
      'The date at the top shows when this policy last changed. We will update it before Trill starts to collect anything new.',
    ] },
  ],
}

export const terms: LegalDoc = {
  title: 'These are the terms and conditions.',
  intro: 'By using Trill you agree to these terms. If you do not agree with them, please do not use it.',
  sections: [
    { id: 'what', title: 'Trill helps with practice, and it is not medical care.', blocks: [
      'Trill supports speech practice between therapy sessions. It does not diagnose, treat or give medical advice, and it does not replace a speech and language therapist.',
      'Trill can mishear a word or give a wrong score. A therapist should listen to the recordings and make every decision about a child’s care.',
    ] },
    { id: 'status', title: 'Trill is an early version.', blocks: [
      'Trill was made for a hackathon. It may change, stop for a while or close, and saved information could be lost. Please keep your own copy of anything important.',
    ] },
    { id: 'practices', title: 'Therapists have some responsibilities.', blocks: [[
      'Get permission from a parent or guardian before a child uses Trill.',
      'Use a nickname, and leave out full names, dates of birth and medical details, including in notes.',
      'Keep the passcode private, and share each link only with the people who look after that child.',
      'Follow the privacy and health record laws that apply where you work.',
    ]] },
    { id: 'families', title: 'A grown-up should be nearby.', blocks: [
      'A parent, guardian or other responsible adult should start each session, agree to these terms for the child and stay close while the child uses Trill.',
      'Please type a nickname, and never a child’s full name.',
    ] },
    { id: 'use', title: 'Please use Trill fairly.', blocks: [[
      'Do not try to open information that belongs to somebody else.',
      'Do not overload the service or use its speech tools for anything except practice.',
      'Do not record a person without their permission.',
      'Do not break the law.',
    ], 'We may block use that puts children, other people or the service at risk.'] },
    { id: 'code', title: 'The code is open source.', blocks: [
      'Trill’s code is available under the [MIT licence](https://github.com/Dominion116/trill/blob/main/LICENSE). The pictures and the typeface have their own open licences. Your recordings, notes and word lists remain yours.',
    ] },
    { id: 'liability', title: 'Trill comes without a guarantee.', blocks: [
      'We provide Trill free of charge and as it is. As far as the law allows, we do not promise that it will always work or be right, and we are not responsible for losses that come from using it.',
      'Nothing in these terms limits a right or a responsibility that the law says cannot be limited.',
    ] },
    { id: 'changes', title: 'These terms can change.', blocks: [
      'The date at the top shows when they last changed. If you keep using Trill after a change, you accept the new terms.',
      contact,
    ] },
  ],
}
