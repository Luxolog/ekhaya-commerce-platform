import PolicyLayout from "@/components/PolicyLayout";

const heading = { fontFamily: "Manrope,sans-serif", fontSize: 21, lineHeight: 1.3, margin: "28px 0 8px", color: "#071B31" };
const paragraph = { margin: "8px 0 14px" };
const list = { paddingLeft: 22, margin: "8px 0 16px" };

export default function TermsPage() {
  return <PolicyLayout title="Terms and Conditions" summary="These terms govern access to and purchases of digital services supplied by Ekhaya Technologies, the technology trading name of Ekhaya Scents (Pty) Ltd, in South Africa.">
    <h2 style={heading}>1. Acceptance</h2>
    <p style={paragraph}>Please read these terms before using our website or purchasing a service. By accessing a service, creating an account or completing a purchase, you agree to the terms that apply to that activity. Where a separate service agreement or quotation applies, it will also form part of the agreement.</p>
    <h2 style={heading}>2. Our services</h2>
    <p style={paragraph}>Ekhaya Technologies provides digital technology solutions for individuals, entrepreneurs and businesses. Services may include:</p>
    <ul style={list}>
      <li>Online store creation and management through Ekhaya Hub.</li>
      <li>Point-of-sale and business management tools through Ekhaya POS.</li>
      <li>Marketplace price research and comparison through Ekhaya Price Checker.</li>
      <li>Business visibility and promotional services through Ekhaya Elevate.</li>
      <li>Custom applications, integrations, software subscriptions and other digital solutions.</li>
    </ul>
    <p style={paragraph}>Features, availability, usage allowances and prices may differ by product, plan or written scope. The description shown for the service at the time of purchase or in an accepted quotation forms part of the service agreement.</p>
    <h2 style={heading}>3. Accounts and security</h2>
    <p style={paragraph}>Customers must provide accurate and current registration information and take reasonable steps to protect their login credentials. Customers are responsible for activity conducted through their accounts, except to the extent that applicable law provides otherwise. Notify us promptly if you suspect unauthorised access.</p>
    <h2 style={heading}>4. Pricing and payments</h2>
    <p style={paragraph}>Prices are displayed in South African Rand (ZAR), unless otherwise stated. The total price, applicable billing period and material service conditions will be shown before payment. Payments are processed through the payment methods made available at checkout. A payment confirmation does not necessarily mean that manual onboarding or service activation is complete.</p>
    <h2 style={heading}>5. Subscriptions, renewal and cancellation</h2>
    <p style={paragraph}>Some services are offered on subscription plans. The plan price, billing interval, included features and renewal arrangements will be disclosed before purchase. A customer will only be charged on a recurring basis where a recurring payment arrangement has been clearly disclosed and expressly authorised. Where a plan is manually renewed, the customer must choose to make the next payment; no automatic debit is implied.</p>
    <p style={paragraph}>Customers may request cancellation in accordance with the service terms and our <a href="/refund-policy/" style={{ color: "#087FAE", fontWeight: 700 }}>Refund, Returns and Cancellation Policy</a>. Statutory cancellation and refund rights remain unaffected.</p>
    <h2 style={heading}>6. Acceptable use</h2>
    <p style={paragraph}>Customers must not use our platforms unlawfully, attempt unauthorised access, interfere with platform security or operation, upload malicious content, abuse service allowances, or copy, resell or redistribute proprietary software without permission.</p>
    <h2 style={heading}>7. Service availability and changes</h2>
    <p style={paragraph}>We aim to provide reliable services, but maintenance, technical faults, third-party outages or events outside our reasonable control may cause temporary interruption. We will take reasonable steps to restore affected services. We may update or improve features, provided that applicable contractual and consumer rights are respected.</p>
    <h2 style={heading}>8. Intellectual property and customer content</h2>
    <p style={paragraph}>Ekhaya Technologies and its licensors retain rights in their branding, software, platform designs and original materials, except where otherwise agreed in writing. Customers retain ownership of content and business information they provide. Customers grant us the limited rights reasonably necessary to host, process and display that content to provide the requested service.</p>
    <h2 style={heading}>9. Privacy</h2>
    <p style={paragraph}>Personal information is handled in accordance with our <a href="/privacy/" style={{ color: "#087FAE", fontWeight: 700 }}>Privacy Notice</a> and applicable data-protection law.</p>
    <h2 style={heading}>10. Liability and consumer rights</h2>
    <p style={paragraph}>Nothing in these terms excludes or limits a right, remedy or liability that cannot lawfully be excluded or limited. Subject to that, we are not liable for indirect or consequential loss arising from circumstances beyond our reasonable control. Nothing in these terms removes protections available to consumers under South African law.</p>
    <h2 style={heading}>11. Changes to these terms</h2>
    <p style={paragraph}>We may update these terms when our services or legal obligations change. The current version and review date will be published on this page. Material changes affecting existing customers will be communicated where reasonably necessary.</p>
    <h2 style={heading}>12. Governing law and contact</h2>
    <p style={paragraph}>These terms are governed by the laws of the Republic of South Africa. For enquiries, complaints or assistance, contact <a href="mailto:hello@ekhayatech.co.za" style={{ color: "#087FAE", fontWeight: 700 }}>hello@ekhayatech.co.za</a> or visit <a href="https://ekhayatech.co.za" style={{ color: "#087FAE", fontWeight: 700 }}>ekhayatech.co.za</a>.</p>
  </PolicyLayout>;
}
