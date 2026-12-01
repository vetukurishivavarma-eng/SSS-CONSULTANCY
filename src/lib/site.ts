export const site = {
  name: "Sahasra Siva Sai Consultancy Pvt Ltd",
  short: "SSS Consultancy",
  url: process.env.SITE_URL ?? "http://localhost:3000",
  description:
    "Visakhapatnam-based railway and infrastructure engineering consultancy: approvals, private sidings, track, OHE, signalling and PMC.",
  address: {
    street: "4-69, Gudlavanipalem, Sagar Nagar",
    city: "Visakhapatnam",
    region: "Andhra Pradesh",
    postal: "530045",
    country: "IN",
  },
  phone: process.env.PUBLIC_PHONE ?? "",
  email: process.env.PUBLIC_EMAIL ?? "",
};
