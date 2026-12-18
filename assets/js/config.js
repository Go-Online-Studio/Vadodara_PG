/**
 * GOTRI PG - Central Business Configuration
 * All business details, contact info, facilities, and feature flags
 * are stored here for easy updates without editing individual HTML pages.
 */
const GOTRI_CONFIG = {
  businessName: "Vadodara PG",
  businessCategory: "PG Accommodation",
  tagline: "A Comfortable Stay. A Better Everyday.",
  altHeading: "Your Home Away From Home in Vadodara.",
  phone: "+91 81558 87965",
  phoneHref: "tel:+918155887965",
  whatsappNumber: "918155887965",
  whatsappEnabled: true,
  whatsappBaseUrl: "https://wa.me/918155887965",
  // Google Apps Script Web App endpoint for storing Visit / Enquiry submissions in Google Sheets
  enquiryScriptUrl: "https://script.google.com/macros/s/AKfycbwy5LmmZ6_wizvASV5I-cs-MTM-RNjBMPf5Gs0Gm5lF0xMKQFpu7Ynr1L8HoMoS1DHA4w/exec",
  // Local Node.js + Express backend API endpoint (used automatically on localhost / 127.0.0.1)
  localBackendEnquiryUrl: "http://localhost:3000/api/enquiries",
  // Supabase public configuration (publishable key only — RLS enforced on server)
  supabase: {
    url: "https://lecwnpczslsxgdmrbxlm.supabase.co",
    publishableKey: "sb_publishable_9NARlWpdMVl-lvyXpr6E1w_XRPfdGY8",
    table: "enquiries",
    schema: "public"
  },
  address: {
    line1: "B-60, Mangalam Society, Rajesh Tower Road",
    line2: "Behind GMERS Hospital, Gotri",
    city: "Vadodara",
    state: "Gujarat",
    country: "India",
    pincode: "390021",
    full: "B-60, Mangalam Society, Rajesh Tower Road, Behind GMERS Hospital, Gotri, Vadodara, Gujarat – 390021, India."
  },
  landmark: "GMERS Hospital, Gotri",
  mapsDirectionsUrl: "https://www.google.com/maps/dir/?api=1&destination=B-60+Mangalam+Society+Rajesh+Tower+Road+Behind+GMERS+Hospital+Gotri+Vadodara+390021",
  mapsEmbedUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3690.988518440605!2d73.14692977507005!3d22.316273979674904!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395fc9875b2fbd09%3A0xcf350d1c06f902dc!2sGOTRI%20PG%20Boys%20and%20girls!5e0!3m2!1sen!2sin!4v1796900405576!5m2!1sen!2sin",
  confirmedFacilities: [
    {
      id: "spacious-rooms",
      title: "Spacious Rooms",
      description: "Comfortable living spaces designed for everyday convenience.",
      icon: "maximize-2"
    },
    {
      id: "wooden-wardrobes",
      title: "Wooden Wardrobes",
      description: "Dedicated storage space to keep your personal belongings organized.",
      icon: "archive"
    },
    {
      id: "clean-hygienic",
      title: "Clean & Hygienic",
      description: "A living environment that prioritizes cleanliness and everyday comfort.",
      icon: "sparkles"
    },
    {
      id: "safe-environment",
      title: "Safe Environment",
      description: "Accommodation focused on providing a comfortable and secure living atmosphere.",
      icon: "shield-check"
    }
  ],
  roomTypes: [
    "Private Room",
    "Double Sharing",
    "Triple Sharing"
  ],
  pricingNote: "Contact for Pricing",
  availabilityNote: "Enquire for Availability",
  reviewsEnabled: false, // Keep hidden until genuine resident reviews are provided
  socialLinks: {
    // Add verified social media URLs here when available
  }
};

if (typeof window !== "undefined") {
  window.GOTRI_CONFIG = GOTRI_CONFIG;
}
