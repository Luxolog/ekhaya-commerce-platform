import Link from "next/link";
export default function SiteFooter() {
 return <footer className="site-footer site-footer-modern">
  <div className="site-footer-main">
   <div className="site-footer-brand"><strong>Ekhaya Technologies</strong><p>Practical digital solutions for businesses ready to move forward.</p><span>South Africa · Built around your business.</span></div>
   <div className="site-footer-column"><strong>PLATFORMS</strong><Link href="https://hub.ekhayatech.co.za/" target="_blank" rel="noopener noreferrer">Ekhaya Hub ↗</Link><Link href="/pos/" target="_blank" rel="noopener noreferrer">Ekhaya POS ↗</Link><Link href="/elevate/" target="_blank" rel="noopener noreferrer">Ekhaya Elevate ↗</Link><Link href="/price-checker/" target="_blank" rel="noopener noreferrer">Price Checker ↗</Link></div>
   <div className="site-footer-column"><strong>COMPANY</strong><Link href="/solutions/">Our services</Link><Link href="/partners/">Become a partner</Link><Link href="/contact/">Contact us</Link><a href="mailto:hello@ekhayatech.co.za">Email our team</a></div>
   <div className="site-footer-column"><strong>INFORMATION</strong><Link href="/terms-and-conditions/">Terms &amp; Conditions</Link><Link href="/refund-policy/">Refund Policy</Link><Link href="/shipping-and-delivery/">Digital Delivery</Link><Link href="/privacy/">Privacy Notice</Link></div>
  </div>
  <div className="site-footer-bottom"><small>© {new Date().getFullYear()} Ekhaya Technologies · South Africa</small><Link href="/owner/login/" className="site-footer-owner-link" aria-label="Owner dashboard login">Owner dashboard</Link></div>
  <style>{`
   .site-footer-modern{max-width:1320px;margin:68px auto 0;padding:0;border:0;display:block;color:#AFC0CE}.site-footer-main{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:35px;padding:44px 0 38px;border-top:1px solid #DCE7EF}
   .site-footer-brand strong{font-family:Manrope,sans-serif;font-size:19px;color:#071B31;letter-spacing:-.03em}.site-footer-brand p{max-width:260px;color:#657B8F;font-size:13px;line-height:1.75;margin:12px 0}.site-footer-brand>span{color:#91A1AF;font-size:10px}
   .site-footer-column{display:flex;flex-direction:column;align-items:flex-start;gap:12px}.site-footer-column strong{color:#079BD3;font-size:9px;letter-spacing:.16em;margin-bottom:4px}.site-footer-column a{color:#61778B;font-size:11px;transition:color .15s}.site-footer-column a:hover{color:#078DBF}
   .site-footer-modern .site-footer-bottom{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:17px 0 24px;border-top:1px solid #DCE7EF;color:#91A1AF}.site-footer-owner-link{color:#8193A3;font-size:9px;font-weight:600;text-decoration:none;opacity:.8}.site-footer-owner-link:hover{color:#079BD3;opacity:1;text-decoration:underline}
   @media(max-width:760px){.site-footer-main{grid-template-columns:repeat(2,minmax(0,1fr));gap:30px 22px}.site-footer-brand{grid-column:1/-1}}@media(max-width:420px){.site-footer-main{gap:25px 14px}.site-footer-column a{font-size:10px}}
  `}</style>
 </footer>;
}