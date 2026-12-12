import PolicyLayout from "@/components/PolicyLayout";

const heading = { fontFamily: "Manrope,sans-serif", fontSize: 21, lineHeight: 1.3, margin: "28px 0 8px", color: "#071B31" };
const paragraph = { margin: "8px 0 14px" };
const list = { paddingLeft: 22, margin: "8px 0 16px" };

export default function ShippingPolicyPage() {
  return <PolicyLayout title="Shipping and Digital Delivery Policy" summary="The Ekhaya Technologies digital services covered by this policy are delivered electronically. We do not dispatch physical goods under this digital-services merchant offering.">
    <h2 style={heading}>1. No physical shipping</h2>
    <p style={paragraph}>Ekhaya Technologies sells digital services through this website. No courier delivery, physical shipping fee or delivery address is required for these purchases. This policy does not cover physical products sold by any separate business or merchant.</p>
    <h2 style={heading}>2. Services delivered electronically</h2>
    <p style={paragraph}>Digital services may include:</p>
    <ul style={list}>
      <li>Ekhaya Hub – online store and business tools.</li>
      <li>Ekhaya POS – point-of-sale and business management tools.</li>
      <li>Ekhaya Price Checker – marketplace price research and comparison tools.</li>
      <li>Ekhaya Elevate – business visibility and promotional services.</li>
      <li>Other digital services described on the Ekhaya Technologies website.</li>
    </ul>
    <h2 style={heading}>3. Access and activation</h2>
    <p style={paragraph}>Where automated activation is supported, access is normally made available after successful payment confirmation. Where manual verification, onboarding or account activation is required, we aim to complete activation within one business day after payment confirmation and receipt of the information reasonably required from the customer. If a different delivery period applies to a particular service or project, it will be communicated before purchase.</p>
    <p style={paragraph}>Access details and service notifications are provided electronically, normally through the customer’s registered email address or account.</p>
    <h2 style={heading}>4. Delivery delays or inability to supply</h2>
    <p style={paragraph}>If access is delayed, customers may contact hello@ekhayatech.co.za. We will investigate and communicate the expected resolution. If we cannot provide a service that has been paid for, customers may exercise applicable cancellation and refund rights under our <a href="/refund-policy/" style={{ color: "#087FAE", fontWeight: 700 }}>Refund, Returns and Cancellation Policy</a> and applicable law.</p>
    <h2 style={heading}>5. Delivery confirmation</h2>
    <p style={paragraph}>Depending on the service, delivery may be confirmed by account activation, access being enabled, an electronic delivery message or completion of the agreed digital work. Customers should ensure that their email address and account details are accurate and that they can access the registered account.</p>
    <h2 style={heading}>6. Customer support</h2>
    <p style={paragraph}>For delivery or activation enquiries, contact <a href="mailto:hello@ekhayatech.co.za" style={{ color: "#087FAE", fontWeight: 700 }}>hello@ekhayatech.co.za</a>.</p>
  </PolicyLayout>;
}
