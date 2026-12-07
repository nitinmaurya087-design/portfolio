NITIN MAURYA PORTFOLIO - how to go live and receive form emails

OPTION 1 (easiest): Netlify Forms - no code, no API key
1. Go to app.netlify.com/drop and drag this whole folder in.
2. Open your site > Forms. Netlify detects the "contact" form automatically.
3. Forms > Form notifications > Add notification > Email, and enter your email.
Every submission is saved in Netlify (Forms tab) and also emailed to you.

OPTION 2: Email function (Resend)
Needs Git or the Netlify CLI deploy (drag-and-drop does not deploy functions).
1. Create a free account at resend.com and copy an API key.
2. In Netlify: Site settings > Environment variables, add
   RESEND_API_KEY = your key
   TO_EMAIL       = your email (use the same email you signed up to Resend with)
3. In index.html set  var ENDPOINT="/.netlify/functions/contact";
4. Deploy again.

Other hosts: use Formspree or Web3Forms and put the endpoint URL in ENDPOINT.
