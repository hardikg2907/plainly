import { Contact, Part } from "@/account/document";
import { Link } from "@/components/link";
import { Page } from "@/components/page";

export default function Terms() {
  return (
    <Page title="Terms" intro="A few rules for using Plainly. Last changed on 30 December 2026.">
      <Part title="The site">
        <p>Plainly is free. You can use it without an account. It comes as it is: it can have mistakes, it can be unavailable, and it can change or stop.</p>
        <p>The lessons are for learning. Check important facts before you rely on them in your work.</p>
      </Part>
      <Part title="Your account">
        <p>Signing in with Google is your choice. Keep your Google account safe, because anyone who can use it can see your progress here.</p>
        <p>You can delete your account at any time. Export a file if you want your own copy.</p>
      </Part>
      <Part title="What you write">
        <p>Your answers, notes and code stay yours. We store them only to show them to you.</p>
        <p>Don’t write anything that you may not share.</p>
      </Part>
      <Part title="Fair use">
        <p>Don’t try to break the site, to reach another person’s account, or to send it more requests than a person would. We may remove an account that does.</p>
      </Part>
      <Part title="Privacy and contact">
        <p>The page <Link to="/privacy" className="font-medium text-primary-ink underline underline-offset-4">Privacy</Link> says what we save. Write to <Contact /> with questions.</p>
      </Part>
    </Page>
  );
}
