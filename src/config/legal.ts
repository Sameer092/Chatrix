// Text shown on the Help, Privacy Policy and Terms screens.
// DRAFT: written to match what the app does today. Have it reviewed, and set
// SUPPORT_EMAIL, before publishing the app.
export const SUPPORT_EMAIL = '';

export const LEGAL_DOCS = {
  help: {
    title: 'Help & Support',
    sections: [
      {
        heading: 'Finding people',
        body: 'Use Search to find people by name or username, then send a friend request from their profile. Requests you receive appear under Friends → Requests.',
      },
      {
        heading: 'Chats and groups',
        body: 'Open a profile and tap Message to start a chat. Create a group from the Groups tab. Long-press one of your own messages to edit or delete it.',
      },
      {
        heading: 'Blocking and reporting',
        body: 'Open the ••• menu on a profile or post to block a user or report content. Blocked users are listed under Settings → Blocked Users, where you can unblock them.',
      },
      {
        heading: 'Forgot your password',
        body: 'On the sign-in screen tap "Forgot password?", then open the email link on the same phone within one hour.',
      },
      {
        heading: 'Deleting your account',
        body: 'Go to Settings → Delete Account. This permanently removes your profile, posts, comments, messages and uploaded files.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'What we collect',
        body: 'Your email address and password (the password is stored only as a secure hash), the profile details you enter (name, username, bio, photos), the posts, comments, likes and messages you create, files you upload, your friend and group connections, when you were last online, and a push notification token if you allow notifications.',
      },
      {
        heading: 'How it is used',
        body: 'Only to run the app: to sign you in, show your content to the people you share it with, deliver messages and notifications, and keep the service secure. We do not sell your data or use it for advertising.',
      },
      {
        heading: 'Who can see what',
        body: 'Your profile, posts, comments and likes are visible to other signed-in users. Direct and group messages, and the files sent in them, are visible only to the members of that chat. Your email address and push token are never shown to other users.',
      },
      {
        heading: 'Where it is stored',
        body: 'Data is stored with Supabase, our database and file storage provider. Push notifications are delivered through Expo and the Apple and Google notification services.',
      },
      {
        heading: 'Your choices',
        body: 'You can edit your profile at any time, block or report other users, and permanently delete your account and its data from Settings → Delete Account.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        heading: 'Using Chatrix',
        body: 'You must provide accurate sign-up details and keep your password safe. You are responsible for what happens under your account.',
      },
      {
        heading: 'Your content',
        body: 'You keep ownership of what you post. By posting, you allow Chatrix to store and display it to the people you share it with so the app can work.',
      },
      {
        heading: 'What is not allowed',
        body: 'No harassment, hate speech, threats, sexual content involving minors, spam, scams, impersonation, or anything illegal. Do not try to access other people\'s accounts or data.',
      },
      {
        heading: 'Moderation',
        body: 'Users can report content and block other users. We may remove content or suspend accounts that break these terms.',
      },
      {
        heading: 'Ending your account',
        body: 'You can delete your account at any time from Settings. The app is provided as is, without warranties.',
      },
    ],
  },
};
