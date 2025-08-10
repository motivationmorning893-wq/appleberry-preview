import React, { useState, useEffect } from 'react'

const LOGO_SRC = '/AppleBerry-Logo.png' // from /public

const nav = [
  { id: 'home', label: 'Home' },
  { id: 'repairs', label: 'Repairs' },
  { id: 'devices', label: 'Pre‑Loved Devices' },
  { id: 'trade', label: 'Trade‑Ins' },
  { id: 'locations', label: 'Locations' },
  { id: 'contact', label: 'Contact' },
]

const fallbackDevices = [
  { name: 'iPhone 12 128GB', price: 'R7,999', tag: 'A‑Grade', img: 'https://placehold.co/600x400' },
  { name: 'iPad 9th Gen 64GB', price: 'R5,499', tag: 'Great Value', img: 'https://placehold.co/600x400' },
  { name: 'MacBook Air M1 256GB', price: 'R13,999', tag: 'Staff Pick', img: 'https://placehold.co/600x400' },
  { name: 'Apple Watch Series 7', price: 'R4,499', tag: 'Hot', img: 'https://placehold.co/600x400' },
]

const services = [
  { title: 'iPhone Repairs', desc: 'Screens, batteries, charging, water damage, diagnostics.', icon: '📱' },
  { title: 'iPad Repairs', desc: 'Cracked glass, LCD, ports, buttons, software restore.', icon: '📲' },
  { title: 'Mac Repairs', desc: 'macOS tune‑ups, SSD/RAM, keyboards, batteries, boards.', icon: '💻' },
  { title: 'Apple Watch', desc: 'Screen/battery swaps, diagnostics, straps & accessories.', icon: '⌚' },
]

const faqs = [
  { q: 'Do you repair iPhones?', a: 'Yes — all models. Most common repairs are screen, battery, charging port.'},
  { q: 'How long does a repair take?', a: 'Many repairs are done in 1–2 hours. Complex board work may take longer.'},
  { q: 'Do you sell pre‑loved devices?', a: 'Yes — fully tested, cleaned, and backed by a warranty.'},
  { q: 'Do you offer warranties?', a: 'Yes — repairs and devices carry warranties. Terms vary.'},
]

const locations = [
  { city: 'East London', addr: 'AppleBerry Care Centre – East London', detail: '(Mon–Fri 9am–5pm)', phone: '061 519 4752' },
  { city: 'Port Alfred', addr: 'AppleBerry Care Centre – Port Alfred', detail: '(Mon–Fri 9am–5pm)', phone: '061 519 4752' },
]

function GradientBtn({ children, href = '#', onClick }) {
  return (
    <a href={href} onClick={onClick}
      className="inline-flex items-center justify-center rounded-2xl px-5 py-3 font-semibold text-white shadow-lg transition hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2"
      style={{ background: 'linear-gradient(90deg,#FF7A00 0%, #FF4500 100%)' }}>
      {children}
    </a>
  )
}

function OutlineBtn({ children, href = '#', onClick }) {
  return (
    <a href={href} onClick={onClick}
      className="inline-flex items-center justify-center rounded-2xl border border-black/10 px-5 py-3 font-semibold text-gray-900 hover:bg-black/5 transition">
      {children}
    </a>
  )
}

function Section({ id, title, subtitle, children }) {
  return (
    <section id={id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="mb-10">
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-3 text-lg text-gray-600 max-w-3xl">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [storeProducts, setStoreProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [posOpen, setPosOpen] = useState(false)
  const [posItems, setPosItems] = useState([]) // {name, qty, price}
  const [posDiscount, setPosDiscount] = useState(0)
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '' })
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [webhookUrl, setWebhookUrl] = useState('https://YOUR-N8N-URL/webhook/pos-ticket')
  const [sending, setSending] = useState(false)

  // Fetch products: try local CSV, else Woo Store API, else fallback
  useEffect(() => {
    const parseCsv = (text) => {
      const lines = text.trim().split(/\r?\n/)
      const headers = lines[0].split(',').map(h => h.trim())
      const arr = []
      for (let i=1;i<lines.length;i++) {
        const cells = lines[i].split(',')
        if (!cells.length) continue
        const obj = {}
        headers.forEach((h, idx) => obj[h] = (cells[idx]||'').trim())
        arr.push(obj)
      }
      return arr
    }

    const fetchProducts = async () => {
      setLoadingProducts(true)
      try {
        // 1) Try local CSV (public/product_inventory.csv)
        const csvRes = await fetch('/product_inventory.csv')
        if (csvRes.ok) {
          const text = await csvRes.text()
          const parsed = parseCsv(text)
          if (parsed.length) {
            const mapped = parsed.map(p => ({
              name: p.name || p.title || 'Product',
              price: p.price ? `R${p.price}` : '',
              tag: p.tag || 'Shop',
              img: p.image || p.img || 'https://placehold.co/600x400',
              link: p.link || '#'
            }))
            setStoreProducts(mapped)
            return
          }
        }
      } catch {}
      try {
        // 2) WooCommerce Store API
        const res = await fetch('https://appleberrycc.co.za/wp-json/wc/store/products?per_page=8&_fields=id,name,prices,images,permalink')
        if (res.ok) {
          const data = await res.json()
          const mapped = data.map(p => ({
            name: p.name,
            price: p.prices?.price ? `R${(Number(p.prices.price)/100).toLocaleString()}` : '',
            tag: 'Shop',
            img: p.images?.[0]?.src || 'https://placehold.co/600x400',
            link: p.permalink,
          }))
          setStoreProducts(mapped)
          return
        }
      } catch {}
      setStoreProducts(fallbackDevices)
      setLoadingProducts(false)
    }
    fetchProducts()
  }, [])

  const addPosItem = (item) => {
    setPosItems(prev => {
      const idx = prev.findIndex(i => i.name === item.name && i.price === item.price)
      if (idx >= 0) {
        const cp = [...prev]; cp[idx] = { ...cp[idx], qty: cp[idx].qty + 1 }; return cp
      }
      const numericPrice = Number(String(item.price||'').replace(/[^0-9.]/g, '')) || 0
      return [...prev, { name: item.name, qty: 1, price: numericPrice }]
    })
  }
  const posSubtotal = posItems.reduce((s, i) => s + i.qty * i.price, 0)
  const posTotal = Math.max(0, posSubtotal - posDiscount)

  const exportCSV = () => {
    const rows = [
      ['Item', 'Qty', 'Price', 'Line Total'],
      ...posItems.map(i => [i.name, i.qty, i.price, (i.qty*i.price).toFixed(2)]),
      ['Discount', '', '', posDiscount.toFixed(2)],
      ['Total', '', '', posTotal.toFixed(2)],
    ]
    const csv = rows.map(r => r.join(',')).join('\\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `appleberry-pos-${Date.now()}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const sendTicket = async () => {
    try {
      setSending(true)
      const payload = {
        customer, payment_method: paymentMethod,
        items: posItems, discount: posDiscount,
        subtotal: posSubtotal, total: posTotal,
        created_at: new Date().toISOString(), source: 'appleberry-pos',
      }
      await fetch(webhookUrl, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)})
      alert('Ticket created & sent to Google Sheet workflow.')
    } catch (e) {
      alert('Could not send ticket. Check webhook URL.')
    } finally { setSending(false) }
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="w-full bg-black text-white text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between">
          <span>Fast. Affordable. Trusted Apple Repairs & Pre‑Loved Devices.</span>
          <a href="https://wa.me/27615194752" className="underline">WhatsApp: 061 519 4752</a>
        </div>
      </div>

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={LOGO_SRC} alt="AppleBerry" className="h-10 w-auto" />
          </div>
          <nav className="hidden md:flex items-center gap-8">
            {nav.map(n => <a key={n.id} href={`#${n.id}`} className="font-medium hover:text-black">{n.label}</a>)}
          </nav>
          <div className="hidden md:flex items-center gap-3">
            <OutlineBtn href="#contact">Book a Repair</OutlineBtn>
            <GradientBtn href="#devices">Shop Pre‑Loved</GradientBtn>
            <OutlineBtn href="#" onClick={(e)=>{e.preventDefault();setPosOpen(true)}}>Open POS</OutlineBtn>
          </div>
          <button className="md:hidden p-2" onClick={()=>setMobileOpen(v=>!v)} aria-label="Toggle menu">☰</button>
        </div>
      </header>

      <section id="home" className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10"
             style={{background:'radial-gradient(80% 60% at 10% 10%, rgba(255,122,0,0.15) 0%, transparent 60%), radial-gradient(80% 60% at 90% 0%, rgba(255,69,0,0.2) 0%, transparent 60%)'}} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Fix it. Upgrade it. Love it.</h1>
            <p className="mt-4 text-lg text-gray-700 max-w-prose">
              AppleBerry Care Centre keeps your Apple tech running at its best. From same‑day repairs to certified
              pre‑loved devices, we’ve got you covered.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <GradientBtn href="#repairs">Get a Repair Quote</GradientBtn>
              <OutlineBtn href="#devices">Browse Devices</OutlineBtn>
              <a href="https://wa.me/27615194752" className="inline-flex items-center justify-center rounded-2xl px-5 py-3 font-semibold text-white" style={{ background: '#25D366' }}>WhatsApp Us</a>
            </div>
            <p className="mt-4 text-sm text-gray-600">* Student specials running during school holidays. Ask in‑store.</p>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] w-full rounded-3xl bg-gradient-to-br from-orange-400 to-orange-600/80 shadow-2xl" />
            <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-4 w-56">
              <p className="text-sm font-semibold">This week only</p>
              <p className="text-xl font-extrabold">10% off iPad repairs</p>
              <p className="text-xs text-gray-600">T&Cs apply.</p>
            </div>
          </div>
        </div>
      </section>

      <Section id="repairs" title="Repairs done right" subtitle="Fast turnarounds, premium parts, and friendly service. Most phone repairs done in 1–2 hours.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map(s => (
            <div key={s.title} className="rounded-2xl border border-black/5 p-6 hover:shadow-md transition bg-white">
              <div className="text-3xl mb-3">{s.icon}</div>
              <h3 className="text-xl font-bold">{s.title}</h3>
              <p className="text-gray-600 mt-2">{s.desc}</p>
              <div className="mt-4"><OutlineBtn href="#contact">Book now</OutlineBtn></div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="devices" title="Certified pre‑loved Apple devices" subtitle="Save big and shop confidently. Every device is tested, cleaned, and backed by a warranty.">
        {loadingProducts && <p className="text-gray-600">Loading products…</p>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(storeProducts.length ? storeProducts : fallbackDevices).map((d, idx) => (
            <div key={idx} className="rounded-2xl border border-black/5 overflow-hidden bg-white hover:shadow-md transition">
              <a href={d.link || '#'} target={d.link ? '_blank' : undefined} rel={d.link ? 'noreferrer' : undefined}>
                <img src={d.img} alt={d.name} className="w-full aspect-[4/3] object-cover" />
              </a>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{d.name}</h3>
                  <span className="text-xs px-2 py-1 rounded-full bg-black/5">{d.tag || 'Shop'}</span>
                </div>
                {d.price && <p className="mt-1 text-lg font-extrabold">{d.price}</p>}
                <div className="mt-3 flex gap-2">
                  <GradientBtn href={d.link || '#contact'}>View</GradientBtn>
                  <OutlineBtn href="#trade">Trade‑in</OutlineBtn>
                  <OutlineBtn href="#" onClick={(e)=>{e.preventDefault(); addPosItem({ name: d.name, price: d.price || 0 })}}>Add to POS</OutlineBtn>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="trade" title="Trade‑in & Upgrade" subtitle="Turn your old Apple device into instant credit. Quick assessments, fair pricing, and a smooth upgrade.">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-black/5 p-6 bg-white">
            <h3 className="text-xl font-bold">How it works</h3>
            <ol className="mt-3 space-y-2 list-decimal list-inside text-gray-700">
              <li>Bring your device for a quick diagnostic & valuation.</li>
              <li>Get a trade‑in offer on the spot.</li>
              <li>Use the credit toward a repair or pre‑loved device.</li>
            </ol>
            <div className="mt-4"><OutlineBtn href="#contact">Request a valuation</OutlineBtn></div>
          </div>
          <div className="rounded-2xl border border-black/5 p-6 bg-white">
            <h3 className="text-xl font-bold">Why AppleBerry?</h3>
            <ul className="mt-3 space-y-2 list-disc list-inside text-gray-700">
              <li>Transparent pricing & friendly advice</li>
              <li>Local support in East London & Port Alfred</li>
              <li>Warranty on devices and repairs</li>
              <li>Student & seasonal specials</li>
            </ul>
          </div>
        </div>
      </Section>

      <Section id="faq" title="FAQs" subtitle="Can’t find an answer? WhatsApp us and we’ll help.">
        <div className="grid md:grid-cols-2 gap-6">
          {faqs.map((f, i) => (
            <details key={i} className="rounded-2xl border border-black/5 p-5 bg-white">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-gray-700">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section id="locations" title="Visit us" subtitle="Two convenient locations. Call or WhatsApp before you pop in for faster service.">
        <div className="grid md:grid-cols-2 gap-6">
          {locations.map((loc, i) => (
            <div key={i} className="rounded-2xl border border-black/5 p-6 bg-white">
              <h3 className="text-xl font-bold">{loc.city}</h3>
              <p className="text-gray-700">{loc.addr} <span className="text-gray-500">{loc.detail}</span></p>
              <p className="mt-1">📞 {loc.phone}</p>
              <div className="mt-4 flex gap-2">
                <GradientBtn href="https://wa.me/27615194752">WhatsApp</GradientBtn>
                <OutlineBtn href="#contact">Get directions</OutlineBtn>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="contact" title="Get a quote" subtitle="Tell us what you need fixed or what you’re looking for. We’ll reply ASAP.">
        <form onSubmit={(e)=>e.preventDefault()} className="grid md:grid-cols-2 gap-6 rounded-2xl border border-black/5 p-6 bg-white">
          <div className="grid gap-4">
            <input className="w-full rounded-xl border px-4 py-3" placeholder="Full name" />
            <input className="w-full rounded-xl border px-4 py-3" placeholder="Email" type="email" />
            <input className="w-full rounded-xl border px-4 py-3" placeholder="Phone (e.g. 061 519 4752)" />
          </div>
          <div className="grid gap-4">
            <select className="w-full rounded-xl border px-4 py-3">
              <option>Service needed</option>
              <option>iPhone Repair</option>
              <option>iPad Repair</option>
              <option>Mac Repair</option>
              <option>Apple Watch</option>
              <option>Pre‑Loved Device</option>
              <option>Trade‑in</option>
            </select>
            <textarea className="w-full rounded-xl border px-4 py-3 h-28" placeholder="Briefly describe the issue or what you’re after…" />
          </div>
          <div className="md:col-span-2 flex flex-wrap gap-3 items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <input id="consent" type="checkbox" className="rounded" />
              <label htmlFor="consent">I agree to be contacted via WhatsApp, phone, or email.</label>
            </div>
            <div className="flex gap-3">
              <GradientBtn href="#">Send request</GradientBtn>
              <OutlineBtn href="https://wa.me/27615194752">WhatsApp us</OutlineBtn>
            </div>
          </div>
        </form>
        <p className="text-xs text-gray-500 mt-2">Admin note: wire this form to n8n/Zapier webhook for Google Sheets CRM capture + WhatsApp automation.</p>
      </Section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl px-8 py-10 text-white text-center" style={{ background: 'linear-gradient(90deg,#FF7A00 0%, #FF4500 100%)' }}>
            <h3 className="text-2xl md:text-3xl font-extrabold">Need it fixed today?</h3>
            <p className="mt-2 text-white/90">Drop by or message us — we’ll get you sorted fast.</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <a href="tel:+27615194752" className="rounded-xl bg-white text-gray-900 px-5 py-3 font-semibold">Call 061 519 4752</a>
              <a href="https://wa.me/27615194752" className="rounded-xl bg-black/20 border border-white/30 px-5 py-3 font-semibold">WhatsApp</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-black text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <img src={LOGO_SRC} alt="AppleBerry" className="h-8" />
            <p className="text-sm text-white/80">Premium Apple repairs & pre‑loved Apple devices in the Eastern Cape.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Services</h4>
            <ul className="space-y-2 text-sm text-white/80">
              <li>iPhone Repairs</li>
              <li>iPad Repairs</li>
              <li>Mac Repairs</li>
              <li>Apple Watch</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Company</h4>
            <ul className="space-y-2 text-sm text-white/80">
              <li><a href="#devices">Pre‑loved Shop</a></li>
              <li><a href="#trade">Trade‑ins</a></li>
              <li><a href="#faq">FAQs</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3">Contact</h4>
            <ul className="space-y-2 text-sm text-white/80">
              <li>admin@appleberrycc.co.za</li>
              <li>061 519 4752</li>
              <li>East London • Port Alfred</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-xs text-white/70">© {new Date().getFullYear()} AppleBerry Care Centre. All rights reserved.</div>
        </div>
      </footer>

      {posOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={()=>setPosOpen(false)}>
          <div className="w-full max-w-3xl bg-white rounded-2xl p-6" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Quick POS</h3>
              <button onClick={()=>setPosOpen(false)} className="text-2xl">×</button>
            </div>
            <p className="text-sm text-gray-600 mt-1">Add items from the shop cards or enter custom lines below.</p>

            <div className="mt-4 space-y-3">
              {posItems.map((i, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input className="col-span-6 rounded-xl border px-3 py-2" value={i.name} onChange={(e)=>setPosItems(prev => prev.map((p,pidx)=>pidx===idx?{...p, name:e.target.value}:p))} />
                  <input className="col-span-2 rounded-xl border px-3 py-2" type="number" min={1} value={i.qty} onChange={(e)=>setPosItems(prev => prev.map((p,pidx)=>pidx===idx?{...p, qty:Number(e.target.value)}:p))} />
                  <input className="col-span-2 rounded-xl border px-3 py-2" type="number" min={0} value={i.price} onChange={(e)=>setPosItems(prev => prev.map((p,pidx)=>pidx===idx?{...p, price:Number(e.target.value)}:p))} />
                  <div className="col-span-2 text-right font-semibold">R{(i.qty * i.price).toFixed(2)}</div>\n                </div>\n              ))}\n              <button className=\"rounded-xl border px-3 py-2\" onClick={()=>setPosItems(p=>[...p,{ name:'Custom Item', qty:1, price:0 }])}>+ Add line</button>\n            </div>\n\n            <div className=\"mt-6 grid grid-cols-2 gap-4\">\n              <div className=\"rounded-xl border p-4\">\n                <label className=\"text-sm text-gray-600\">Discount (R)</label>\n                <input className=\"mt-2 w-full rounded-xl border px-3 py-2\" type=\"number\" min={0} value={posDiscount} onChange={(e)=>setPosDiscount(Number(e.target.value))} />\n              </div>\n              <div className=\"rounded-xl border p-4\">\n                <div className=\"flex items-center justify-between\"><span className=\"text-gray-600\">Subtotal</span><span className=\"font-semibold\">R{posSubtotal.toFixed(2)}</span></div>\n                <div className=\"flex items-center justify-between\"><span className=\"text-gray-600\">Discount</span><span className=\"font-semibold\">R{posDiscount.toFixed(2)}</span></div>\n                <div className=\"flex items-center justify-between text-lg mt-2\"><span>Total</span><span className=\"font-extrabold\">R{posTotal.toFixed(2)}</span></div>\n              </div>\n            </div>\n\n            <div className=\"mt-6 grid md:grid-cols-2 gap-4\">\n              <div className=\"rounded-xl border p-4 grid gap-2\">\n                <label className=\"text-sm text-gray-600\">Payment Method</label>\n                <select className=\"rounded-xl border px-3 py-2\" value={paymentMethod} onChange={(e)=>setPaymentMethod(e.target.value)}>\n                  <option>Cash</option>\n                  <option>EFT</option>\n                  <option>Card</option>\n                </select>\n              </div>\n              <div className=\"rounded-xl border p-4 grid gap-2\">\n                <label className=\"text-sm text-gray-600\">Customer</label>\n                <input className=\"rounded-xl border px-3 py-2\" placeholder=\"Full name\" value={customer.name} onChange={(e)=>setCustomer({...customer, name:e.target.value})} />\n                <input className=\"rounded-xl border px-3 py-2\" placeholder=\"Phone\" value={customer.phone} onChange={(e)=>setCustomer({...customer, phone:e.target.value})} />\n                <input className=\"rounded-xl border px-3 py-2\" placeholder=\"Email (optional)\" type=\"email\" value={customer.email} onChange={(e)=>setCustomer({...customer, email:e.target.value})} />\n              </div>\n            </div>\n\n            <div className=\"mt-6 grid md:grid-cols-3 gap-4\">\n              <div className=\"rounded-xl border p-4\">\n                <label className=\"text-sm text-gray-600\">Ticket → Google Sheet Webhook</label>\n                <input className=\"mt-2 w-full rounded-xl border px-3 py-2\" placeholder=\"https://...\" value={webhookUrl} onChange={(e)=>setWebhookUrl(e.target.value)} />\n                <p className=\"text-xs text-gray-500 mt-1\">Point to your n8n/Zapier webhook that writes to Google Sheets.</p>\n              </div>\n              <div className=\"rounded-xl border p-4 flex items-center justify-center text-center\">\n                <div>\n                  <p className=\"text-sm mb-2\">Issue printed ticket/receipt after sending.</p>\n                  <button className=\"rounded-xl border px-4 py-2\" onClick={()=>window.print()}>Print Ticket</button>\n                </div>\n              </div>\n              <div className=\"rounded-xl border p-4 flex items-center justify-center\">\n                <button disabled={sending} className=\"rounded-xl px-5 py-3 font-semibold text-white\" style={{ background: 'linear-gradient(90deg,#FF7A00 0%, #FF4500 100%)' }} onClick={sendTicket}>\n                  {sending ? 'Sending…' : 'Create Ticket & Log'}\n                </button>\n              </div>\n            </div>\n          </div>\n        </div>\n      )}\n    </div>\n  )\n}\n