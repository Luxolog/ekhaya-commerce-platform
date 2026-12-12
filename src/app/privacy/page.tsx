import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PrivacyPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        maxWidth: "none",
        margin: 0,
        padding: "24px clamp(20px,6vw,76px) 64px",
        fontFamily: "'DM Sans',sans-serif",
        lineHeight: 1.75,
        color: "#071B31",
        background: "#F4F8FC",
      }}
    >
      <SiteHeader active="privacy" />
      <section style={{maxWidth:820,margin:"64px auto 0",padding:"clamp(24px,4vw,42px)",background:"#fff",border:"1px solid #DCE8F1",borderRadius:14}}>
      <a href="/account/" style={{color:"#087FAE",fontWeight:700}}>← Seller account</a>
      <h1 style={{fontFamily:"Manrope,sans-serif",fontSize:"clamp(32px,5vw,48px)",letterSpacing:"-.04em",lineHeight:1.1}}>Ekhaya Technologies Privacy Notice</h1>
      <p>Version 1.3 · 12 December 2026</p>

      <p>
        Ekhaya Technologies respects your privacy and is committed to handling
        personal information responsibly. This notice explains how personal
        information is processed when you use our website, accounts, Ekhaya Hub, Ekhaya POS,
        Ekhaya Price Checker, Ekhaya Elevate and other digital services. It is intended to be read in accordance with
        the Protection of Personal Information Act 4 of 2013 (POPIA) and other
        applicable South African law.
      </p>

      <h2>1. Who is responsible?</h2>
      <p>
        Ekhaya Technologies is the operating name of the technology business
        operated by Ekhaya Scents (Pty) Ltd, a company registered in South
        Africa. For processing activities where it determines the purpose and
        means of processing, Ekhaya Scents (Pty) Ltd is the responsible party
        under POPIA.
      </p>
      <p>
        Where Ekhaya Technologies processes personal information on behalf of
        a seller, marketplace or business client, that client may be the
        responsible party and Ekhaya Technologies may act as its operator,
        subject to the applicable agreement and instructions.
      </p>

      <h2>2. Personal information we may collect</h2>
      <p>Depending on how you use the service, we may process:</p>
      <ul>
        <li>Names and contact details, such as email address and telephone number.</li>
        <li>Account details, authentication information and account identifiers.</li>
        <li>Seller, merchant, business and marketplace account information that you provide.</li>
        <li>Store, product, order, sales, inventory, staff and service information that you submit when using relevant business platforms.</li>
        <li>Subscription details and payment transaction references. Payment card and banking credentials are handled by the relevant payment provider.</li>
        <li>Product searches, search terms and related service activity.</li>
        <li>Support requests and communications you send to us.</li>
        <li>Technical information such as browser, device, security and access logs.</li>
      </ul>
      <p>
        Please do not submit marketplace passwords, payment card details or
        sensitive personal information unless a service specifically requires
        it and provides an appropriate secure process.
      </p>

      <h2>3. Why we use personal information</h2>
      <p>We use personal information where reasonably necessary to:</p>
      <ul>
        <li>Create, administer and secure user and seller accounts.</li>
        <li>Authenticate users and provide requested platform features.</li>
        <li>Provide product searches and related price-checking services.</li>
        <li>Respond to enquiries and provide customer or technical support.</li>
        <li>Maintain service quality, prevent fraud and investigate misuse.</li>
        <li>Meet contractual, legal and regulatory obligations.</li>
      </ul>

      <h2>4. Lawful grounds for processing</h2>
      <p>
        We process personal information only where a lawful justification
        applies under POPIA. Depending on the activity, this may include your
        consent, steps taken at your request before entering into a contract,
        performance of a contract, compliance with a legal obligation, or a
        legitimate interest permitted by law. Where consent is relied upon,
        you may withdraw it, subject to legal and contractual limitations.
      </p>

      <h2>5. Marketing communications</h2>
      <p>
        Where we send direct marketing by electronic communication, we will do
        so in accordance with POPIA. Where consent is required, it will be
        requested separately. You may opt out or object to direct marketing at
        any time using the unsubscribe method provided or by contacting us.
      </p>

      <h2>6. When information may be shared</h2>
      <p>
        We do not sell personal information. We may disclose or make
        information available where reasonably necessary to provide the
        service, including to authorised service providers, professional
        advisers, relevant business clients or marketplace partners, and
        public authorities where disclosure is required or authorised by law.
        We limit disclosures to what is relevant for the applicable purpose
        and require appropriate confidentiality and security safeguards from
        operators processing information on our behalf.
      </p>

      <h2>7. Processing outside South Africa</h2>
      <p>
        If personal information is transferred to or accessed from another
        country, we will take steps to ensure that the transfer is permitted
        under section 72 of POPIA. This may include ensuring an adequate level
        of protection, appropriate binding agreements or another lawful
        exception under POPIA.
      </p>

      <h2>8. Security and information compromises</h2>
      <p>
        We take reasonably practicable technical and organisational measures
        to protect personal information against loss, damage, unauthorised
        destruction, unlawful access or unauthorised processing. No method of
        transmission or storage can be guaranteed to be completely secure.
        Where a security compromise triggers a legal notification duty, we
        will notify affected data subjects and the Information Regulator as
        required by POPIA.
      </p>

      <h2>9. How long we keep information</h2>
      <p>
        We retain personal information only for as long as it is needed for
        the purpose for which it was collected, to perform a contract, to
        comply with applicable law, or to establish, exercise or defend legal
        rights. When it is no longer required, it will be securely deleted,
        destroyed or de-identified in accordance with applicable requirements.
      </p>

      <h2>10. Your rights</h2>
      <p>
        Subject to POPIA and other applicable law, you may request access to
        personal information we hold about you, ask for inaccurate or
        incomplete information to be corrected, request deletion where
        legally permitted, object to certain processing, withdraw consent
        where consent is the basis for processing, and object to direct
        marketing. We may need to verify your identity before responding and
        certain lawful grounds may limit a request.
      </p>
      <p>
        To exercise these rights or raise a privacy concern, contact us at{" "}
        <a href="mailto:hello@ekhayatech.co.za">hello@ekhayatech.co.za</a>.
        You may also lodge a complaint with the Information Regulator of South
        Africa at{" "}
        <a href="https://inforegulator.org.za/" target="_blank" rel="noreferrer">
          inforegulator.org.za
        </a>.
      </p>

      <h2>11. Cookies and similar technologies</h2>
      <p>
        Our website may use cookies or similar technologies that are necessary
        for core functions such as account sessions, security and user
        preferences. You can manage cookies through your browser settings;
        disabling certain cookies may affect website functionality.
      </p>

      <h2>12. Third-party websites</h2>
      <p>
        Our services may contain links to third-party websites or services.
        Those services operate under their own terms and privacy notices.
        Please review their privacy information before providing them with
        personal information.
      </p>

      <h2>13. Changes to this notice</h2>
      <p>
        We may update this notice when our services, processing practices or
        legal obligations change. The latest version will be published on
        this page with its version number and effective date.
      </p>

      <h2>14. Contact us</h2>
      <p>
        For all privacy enquiries, access or correction requests, objections
        and complaints, contact:
      </p>
      <p>
        <strong>Ekhaya Technologies</strong>
        <br />
        Operated by Ekhaya Scents (Pty) Ltd
        <br />
        Email: <a href="mailto:hello@ekhayatech.co.za">hello@ekhayatech.co.za</a>
        <br />
        Website: <a href="https://ekhayatech.co.za">ekhayatech.co.za</a>
      </p>

      </section>
      <SiteFooter />
    </main>
  );
}
