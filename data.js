// ==========================================================================
// BM COLLECTION — Default Store Data (Brands, Categories & Curated Products)
// Persisted & extended in localStorage via app.js
// ==========================================================================

window.BM_DEFAULTS = {
  whatsappNumber: "923134973336",

  brands: [
    { name: "Khaadi", tagline: "Craft & Lawn" },
    { name: "Zellbury", tagline: "Everyday Pret" },
    { name: "Sapphire", tagline: "Modern Heritage" },
    { name: "Limelight", tagline: "Festive & Stoles" },
    { name: "J.", tagline: "Classic Eastern" },
    { name: "Sana Safinaz", tagline: "Luxury Couture" },
    { name: "BM Signature", tagline: "House Curated" }
  ],

  categories: [
    {
      name: "Stitched",
      subtitle: "2-Piece & 3-Piece Ready to Wear",
      image: "assets/images/stitched-emerald.jpg"
    },
    {
      name: "Unstitched",
      subtitle: "Lawn, Cambric & Festive Fabrics",
      image: "assets/images/unstitched-maroon.jpg"
    },
    {
      name: "Stoles & Shawls",
      subtitle: "Pashmina, Jacquard & Chiffon",
      image: "assets/images/stole-pashmina.jpg"
    },
    {
      name: "Jewelry",
      subtitle: "Kundan, Jhumkas & Bangles",
      image: "assets/images/jewelry-kundan.jpg"
    },
    {
      name: "Footwear & Bags",
      subtitle: "Embroidered Khussas & Clutches",
      image: "assets/images/accessories-khussa.jpg"
    }
  ],

  products: [
    {
      id: "bm-101",
      brand: "Khaadi",
      category: "Stitched",
      title: "Sage Floral Embroidered Pret",
      subtitle: "3-Piece • Swiss Lawn & Chiffon Dupatta",
      price: 6890,
      oldPrice: 8200,
      badge: "Bestseller",
      sizes: ["XS", "S", "M", "L", "XL"],
      image: "assets/images/stitched-emerald.jpg",
      description: "Signature Khaadi ready-to-wear sage green embroidered kurta paired with crisp ivory straight trousers and an airy chiffon dupatta. Breathable summer weave ideal for daytime elegance."
    },
    {
      id: "bm-102",
      brand: "Zellbury",
      category: "Unstitched",
      title: "Royal Maroon Heritage Lawn",
      subtitle: "3-Piece Unstitched • Printed + Embroidered Neckline",
      price: 3690,
      oldPrice: 4290,
      badge: "Sale",
      sizes: ["Unstitched (3-Piece)"],
      image: "assets/images/unstitched-maroon.jpg",
      gallery: [
        "assets/images/unstitched-maroon.jpg",
        "assets/images/maroon-angle-closeup.jpg",
        "assets/images/maroon-angle-drape.jpg"
      ],
      description: "Zellbury bestselling deep maroon unstitched lawn collection featuring intricate antique gold floral prints, embroidered organza neckline patch, and silky printed dupatta."
    },
    {
      id: "bm-103",
      brand: "Sapphire",
      category: "Stitched",
      title: "Ivory Chikankari Kurta Set",
      subtitle: "2-Piece • Cotton Schiffli & Shalwar",
      price: 5490,
      oldPrice: null,
      badge: "New Arrival",
      sizes: ["S", "M", "L", "XL"],
      image: "assets/images/stitched-ivory.jpg",
      description: "Refined ivory and blush chikankari kurta tailored in a relaxed A-line cut with matching tailored bottoms. Effortless day-to-evening sophistication."
    },
    {
      id: "bm-104",
      brand: "Limelight",
      category: "Stoles & Shawls",
      title: "Kashmiri Paisley Pashmina Stole",
      subtitle: "Winter Jacquard • 80 x 28 inches",
      price: 2290,
      oldPrice: 2790,
      badge: "Bestseller",
      sizes: ["Free Size"],
      image: "assets/images/stole-pashmina.jpg",
      description: "Ultra-soft Limelight woven jacquard staller in warm mustard gold and rust paisley tones. Lightweight warmth designed to pair seamlessly with solids or winter khaddar."
    },
    {
      id: "bm-105",
      brand: "BM Signature",
      category: "Jewelry",
      title: "Noor Kundan Pearl Jhumka Set",
      subtitle: "24k Gold-Plated • Necklace + Jhumkas",
      price: 3450,
      oldPrice: 4100,
      badge: "Limited Edition",
      sizes: ["Free Size"],
      image: "assets/images/jewelry-kundan.jpg",
      description: "Handcrafted festive kundan choker necklace and matching pearl-drop jhumkas finished in antique gold polish. Lightweight comfort for weddings and Eid."
    },
    {
      id: "bm-106",
      brand: "Sana Safinaz",
      category: "Unstitched",
      title: "Mint & Peach Pastel Luxury Lawn",
      subtitle: "3-Piece Unstitched • Organza Dupatta",
      price: 7950,
      oldPrice: null,
      badge: "New Arrival",
      sizes: ["Unstitched (3-Piece)"],
      image: "assets/images/unstitched-pastel.jpg",
      description: "Sana Safinaz Muzlin-inspired pastel mint unstitched ensemble with embroidered motifs, dyed cambric trouser fabric, and delicate peach-tinted organza dupatta."
    },
    {
      id: "bm-107",
      brand: "J.",
      category: "Stoles & Shawls",
      title: "Zari Border Crinkle Chiffon Stole",
      subtitle: "Festive Dupatta / Staller • Dusty Rose & Emerald",
      price: 1890,
      oldPrice: 2200,
      badge: "Sale",
      sizes: ["Free Size"],
      image: "assets/images/stole-chiffon.jpg",
      description: "Draped crinkle chiffon staller accented with delicate golden zari weaving along the borders. Versatile styling for both casual kurtis and formal pret."
    },
    {
      id: "bm-108",
      brand: "BM Signature",
      category: "Footwear & Bags",
      title: "Zardozi Velvet Khussa & Clutch",
      subtitle: "Handcrafted • Cushioned Leather Sole",
      price: 4250,
      oldPrice: 4950,
      badge: "New Arrival",
      sizes: ["36", "37", "38", "39", "40", "41"],
      image: "assets/images/accessories-khussa.jpg",
      description: "Artisanal champagne gold and deep teal embroidered khussa with double-padded sole for all-day comfort, paired with an embellished evening clutch."
    },
    {
      id: "bm-109",
      brand: "Zellbury",
      category: "Stitched",
      title: "Zellbury Everyday Printed Co-ord",
      subtitle: "2-Piece • Soft Cambric Shirt & Trouser",
      price: 3290,
      oldPrice: 3790,
      badge: "Sale",
      sizes: ["XS", "S", "M", "L"],
      image: "assets/images/stitched-ivory.jpg",
      description: "Fresh modern print co-ord set by Zellbury, stitched for crisp daily wear at university or work with minimal ironing needed."
    },
    {
      id: "bm-110",
      brand: "Khaadi",
      category: "Unstitched",
      title: "Khaadi Classic Embroidered Lawn",
      subtitle: "3-Piece Unstitched • Slub Lawn + Voile Dupatta",
      price: 4890,
      oldPrice: null,
      badge: "Bestseller",
      sizes: ["Unstitched (3-Piece)"],
      image: "assets/images/unstitched-maroon.jpg",
      description: "Original Khaadi unstitched 3-piece slub lawn suit with vibrant heritage embroidery and breathable cotton voile dupatta."
    },
    {
      id: "bm-111",
      brand: "Sapphire",
      category: "Stoles & Shawls",
      title: "Sapphire Textured Modal Staller",
      subtitle: "All-Season • 78 x 30 inches",
      price: 1650,
      oldPrice: null,
      badge: "",
      sizes: ["Free Size"],
      image: "assets/images/stole-chiffon.jpg",
      description: "Soft modal-viscose staller in warm neutral hues with subtle fringed edges, designed for daily modest and contemporary wear."
    },
    {
      id: "bm-112",
      brand: "Limelight",
      category: "Jewelry",
      title: "Meenakari Festive Studs & Bangles",
      subtitle: "Hand-enameled Brass • Gift Box Included",
      price: 2150,
      oldPrice: 2600,
      badge: "Sale",
      sizes: ["2.4", "2.6", "2.8"],
      image: "assets/images/jewelry-kundan.jpg",
      description: "Vibrant hand-painted meenakari bangles paired with statement gold-toned studs, curated to match eastern festive wardrobes."
    }
  ]
};

