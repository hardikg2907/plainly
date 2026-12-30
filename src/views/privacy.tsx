import { Contact, Items, Part } from "@/account/document";
import { Link } from "@/components/link";
import { Page } from "@/components/page";

const SAVED: [what: string, why: string][] = [
  ["Google’s number for your account", "To find your progress again"],
  ["Your lessons, results, study days and study plan", "To show them on each of your devices"],
  ["Your answers, your notes and the code that you write", "To show them on each of your devices"],
  ["The links to your projects", "To show them on each of your devices"],
  ["The time of each change", "To join the work of two devices"],
  ["The day when your account was made, and about when you last visited", "To delete accounts that nobody uses"],
  ["A few technical details, such as a random number and a count of saves", "To run the account safely"],
  ["Copies of your progress from up to three study days", "To repair our own mistakes"],
];

export default function Privacy() {
  return (
    <Page title="Privacy" intro="What Plainly saves, where, and for how long. Last changed on 30 December 2026.">
      <Part title="The short answer">
        <Items>
          <li>Without signing in, your progress stays in your browser. It is not sent to us.</li>
          <li>When you sign in, we save your progress and what you write, so that you have both on all your devices.</li>
          <li>We don’t save your name, your email address or your picture.</li>
          <li>We show no ads, we don’t sell your data, and we don’t use it to train AI.</li>
          <li>You can export your progress and delete your account yourself, at any time.</li>
        </Items>
      </Part>
      <Part title="What we save when you sign in">
        <table className="w-full text-left">
          <thead className="type-label text-muted-foreground"><tr><th scope="col" className="w-1/2 py-1 pr-4 font-medium">What</th><th scope="col" className="font-medium">Why</th></tr></thead>
          <tbody>{SAVED.map(([what, why]) => <tr key={what} className="border-t align-top"><th scope="row" className="py-2 pr-4 font-normal">{what}</th><td className="py-2 text-muted-foreground">{why}</td></tr>)}</tbody>
        </table>
        <p>This is personal data, because Google’s number belongs to you. We ask Google only for that number and your email address. The address stays in your own browser, to show who is signed in.</p>
      </Part>
      <Part title="Where it is">
        <p>Your account is stored with Google Cloud in India. The site runs on Vercel. Both companies handle the data for us.</p>
        <p>Vercel also keeps its own technical records of all requests to the site, such as the network address that a request came from.</p>
        <p>When you open ChatGPT or Claude from a page, the words in that link go to that company. Nothing goes there before you press the link.</p>
      </Part>
      <Part title="How long it stays">
        <p>It stays until you delete it. Open Settings or the page <Link to="/progress" className="font-medium text-primary-ink underline underline-offset-4">Progress</Link>, and choose “Delete my account”. Your progress, your texts and all copies are then deleted at once.</p>
        <p>For a day or two, a small technical record stays, with Google’s number and the time of the deletion. Then it is deleted too. Google and Vercel can keep data in their own systems for longer, and we don’t know for how long.</p>
        <p>We also delete an account that nobody has visited for 3 years.</p>
      </Part>
      <Part title="Cookies and storage in your browser">
        <Items>
          <li>An encrypted cookie keeps you signed in, for up to 90 days. It holds Google’s number and your email address.</li>
          <li>A second cookie exists only for the few minutes of the sign-in with Google.</li>
          <li>Local storage holds your progress, the text that you are writing and who is signed in. It also holds your choices for the theme, the sounds and the side menu.</li>
        </Items>
        <p>There are no cookies for ads or for counting visitors.</p>
      </Part>
      <Part title="Questions and complaints">
        <p>Write to <Contact />. You can ask us to show, correct or delete your data.</p>
      </Part>
    </Page>
  );
}
