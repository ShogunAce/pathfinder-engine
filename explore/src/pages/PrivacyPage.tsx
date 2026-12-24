import { Footer } from "../panels/Chrome";
export const PrivacyPage = () => (
  <main tabIndex={-1} className="page narrow">
    <h1>Privacy and wall rules</h1>
    <h2>If you only look around</h2><p>The site does not ask who you are and sets no advertising cookies. A draft pick, a draft problem and your list of saved projects stay in your browser. Our host, Google Firebase, handles your connection and may log technical details such as your IP address.</p><p>Projects open on other sites with their own privacy rules. We do not tell them who you are or see what you do there.</p>
    <h2>If you post to the wall</h2><p>We store the name you type, the problem, your rating, your idea, the time and a random id for your device. After a person approves it, everyone can see your pick. We do not ask for an email or a phone number.</p><p>If you tap "I would work on this too", we store only the random id and the time.</p>
    <h2>Delete your pick</h2><p>Open the wall on the same device and browser you used, then press Delete under "Your picks". If you clear your browser data, that link to your pick is lost.</p>
    <h2>Wall rules</h2><ul className="plain"><li>You must be 13 or older to post.</li><li>Use a first name or a nickname.</li><li>No emails, phone numbers, links or social media names.</li><li>Do not name or describe a private person.</li><li>Be kind about the people living with these problems.</li></ul><p>A person reads every pick first. Picks that break a rule are not shown.</p>
    <Footer />
  </main>
);
