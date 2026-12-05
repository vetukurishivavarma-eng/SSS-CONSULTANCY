export const site = {
  name: "Sahasra Siva Sai Consultancy Pvt Ltd",
  short: "SSS Consultancy",
  url: process.env.SITE_URL ?? "http://localhost:3000",
  description:
    "Visakhapatnam-based railway and infrastructure engineering consultancy: approvals, private sidings, track, OHE, signalling and PMC.",
  address: {
    street: "Flat No. 404, Ramsai Apartment, Pedawaltair",
    city: "Visakhapatnam",
    region: "Andhra Pradesh",
    postal: "530017",
    country: "IN",
  },
  // From the company visiting card. Only the office number: the card's second number is personal, keep it off the site.
  phone: process.env.PUBLIC_PHONE || "+91 63004 28604",
  email: process.env.PUBLIC_EMAIL || "sahasrashivasaic@gmail.com",
};

/** wa.me link to the office number with a ready-to-send first message. */
export const whatsappUrl = (text = "Hello Sahasra Siva Sai Consultancy, I would like to enquire about your services.") =>
  `https://wa.me/${site.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
