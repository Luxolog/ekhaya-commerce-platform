import PolicyLayout from "@/components/PolicyLayout";

const heading = { fontFamily: "Manrope,sans-serif", fontSize: 21, lineHeight: 1.3, margin: "28px 0 8px", color: "#071B31" };
const paragraph = { margin: "8px 0 14px" };
const list = { paddingLeft: 22, margin: "8px 0 16px" };

export default function RefundPolicyPage() {
  return <PolicyLayout title="Refund, Returns and Cancellation Policy" summary="This policy applies to digital products, software platforms, subscriptions and business technology services supplied by Ekhaya Technologies in South Africa.">
    <h2 style={heading}>1. Digital services</h2>
    <p style={paragraph}>Ekhaya Technologies provides digital services including Ekhaya Hub, Ekhaya POS, Ekhaya Price Checker, Ekhaya Elevate and other digital solutions advertised on our website. Services are supplied electronically. Physical returns and courier exchanges do not apply to these digital purchases.</p>
    <p style={paragraph}>Customers should review the service description, features, subscription price and billing frequency before confirming a purchase.</p>
    <h2 style={heading}>2. When a refund may be requested</h2>
    <p style={paragraph}>Customers may contact us to request a refund in circumstances including:</p>
    <ul style={list}>
      <li>A duplicate payment was processed.</li>
      <li>The amount charged was incorrect.</li>
      <li>A paid service was not made available within the delivery period communicated to the customer.</li>
      <li>Ekhaya Technologies materially failed to provide the service purchased.</li>
      <li>A refund is otherwise required under applicable South African law.</li>
    </ul>
    <p style={paragraph}>Each request will be considered fairly, based on the circumstances, the service supplied and applicable consumer protection legislation. Nothing in this policy removes or limits a right that cannot lawfully be excluded.</p>
    <h2 style={heading}>3. Statutory cancellation and cooling-off rights</h2>
    <p style={paragraph}>Where applicable, customers retain cancellation and cooling-off rights under the Electronic Communications and Transactions Act 25 of 2002, the Consumer Protection Act 68 of 2008 and other applicable legislation. The application of a cooling-off right may depend on the type of transaction, service and whether supply has commenced with the customer’s consent. We will assess requests in accordance with the law.</p>
    <h2 style={heading}>4. Subscription cancellation</h2>
    <p style={paragraph}>Customers may request cancellation through the relevant account facilities, where available, or by emailing hello@ekhayatech.co.za. For services billed on a recurring basis, cancellation will stop future renewals and take effect in accordance with the subscription terms and applicable law. Unless the law or a written agreement provides otherwise, cancellation does not automatically create a refund for a service period already supplied.</p>
    <p style={paragraph}>Where a service is manually renewed, no further payment is due unless the customer chooses to renew. Any recurring payment arrangement, amount and billing interval must be disclosed and expressly authorised before it is activated.</p>
    <h2 style={heading}>5. Refund method and timing</h2>
    <p style={paragraph}>Approved refunds will, where reasonably possible, be returned through the original payment method. The time taken for funds to reflect may depend on the payment provider and the customer’s bank. Any statutory refund deadline will be observed.</p>
    <h2 style={heading}>6. How to request assistance</h2>
    <p style={paragraph}>Email <a href="mailto:hello@ekhayatech.co.za" style={{ color: "#087FAE", fontWeight: 700 }}>hello@ekhayatech.co.za</a> and include your full name, payment reference or transaction ID, the service purchased and a short explanation of the issue. We aim to acknowledge requests within two business days. This acknowledgement target is not a limit on statutory rights or refund deadlines.</p>
  </PolicyLayout>;
}
