export const BRAND = {
  name: 'BizBoost SA™', phone: '062 463 4108', phoneLink: '+27624634108',
  email: 'emmarentia299@gmail.com', address: 'Langebaanweg, Langebaan, West Coast, Western Cape, South Africa',
  source: 'https://biz-boost-connect.base44.app'
};
// Public image paths observed on the live BizBoost site. Local fallbacks are provided in the UI.
export const IMAGES = {
  logo: '/assets/bizboost-sa-logo.svg',
  cammy: '/assets/cammy-rainbow-purple.webp',
  heroVideo: '/assets/bizboost-focus-hero.mp4',
  heroVideoPoster: '/assets/bizboost-focus-hero-poster.jpg',
  workshop: '/assets/cape-town-hero.png',
  entrepreneurs: '/assets/business-owners.jpg',
  shops: '/assets/community-network.jpg',
  westcoast: '/assets/south-africa-discovery.jpg',
  lagoon: '/assets/south-africa-coast-hero.jpg',
  whatsapp: '/assets/community-network.jpg',
  province: '/assets/south-africa-discovery.jpg',
  partner: '/assets/business-partnership.jpg',
  finance: '/assets/earnings-calculator.jpg'
};
export const PROVINCES = [
  {key:'gauteng',name:'Gauteng',abbr:'GP',tagline:'The economic engine of South Africa',cities:['Johannesburg','Pretoria','Sandton','Midrand','Centurion','Soweto','Randburg','Roodepoort','Germiston','Kempton Park'],communities:7},
  {key:'western-cape',name:'Western Cape',abbr:'WC',tagline:'Cape Town, the Winelands and the Garden Route',cities:['Cape Town','Stellenbosch','Paarl','George','Langebaan','Vredenburg','Saldanha'],communities:4},
  {key:'kwazulu-natal',name:'KwaZulu-Natal',abbr:'KZN',tagline:'Durban, the coast and the Midlands',cities:['Durban','Pietermaritzburg','Ballito','Umhlanga','Newcastle','Richards Bay'],communities:4},
  {key:'eastern-cape',name:'Eastern Cape',abbr:'EC',tagline:'Gqeberha, East London and beyond',cities:['Gqeberha','East London','Mthatha','Jeffreys Bay','Grahamstown'],communities:2},
  {key:'free-state',name:'Free State',abbr:'FS',tagline:'Bloemfontein and the heartland',cities:['Bloemfontein','Welkom','Bethlehem','Kroonstad','Sasolburg'],communities:2},
  {key:'limpopo',name:'Limpopo',abbr:'LP',tagline:'Polokwane and the far north',cities:['Polokwane','Tzaneen','Thohoyandou','Mokopane','Lephalale'],communities:2},
  {key:'mpumalanga',name:'Mpumalanga',abbr:'MP',tagline:'Mbombela and the Lowveld',cities:['Mbombela','White River','Secunda','Middelburg','Emalahleni'],communities:2},
  {key:'north-west',name:'North West',abbr:'NW',tagline:'Rustenburg, Potchefstroom and mining country',cities:['Rustenburg','Potchefstroom','Klerksdorp','Mahikeng','Brits'],communities:2},
  {key:'northern-cape',name:'Northern Cape',abbr:'NC',tagline:'Kimberley and the wide open Karoo',cities:['Kimberley','Upington','Kuruman','Springbok'],communities:2}
];
export const INDUSTRIES = [
  ['agriculture-outdoor-rural','Agriculture, Outdoor & Rural','🌱'],['beauty-health-wellness','Beauty, Health & Wellness','✦'],['home-property-construction','Home, Property & Construction','⌂'],['creative-media-digital','Creative, Media & Digital','✳'],['food-hospitality-events','Food, Hospitality & Events','♨'],['pets-animal-care','Pets & Animal Care','♡'],['automotive-transport-logistics','Automotive, Transport & Logistics','↗'],['property-real-estate-moving','Property, Real Estate & Moving','⌂'],['professional-business-services','Professional & Business Services','▤'],['trades-industrial-technical','Trades, Industrial & Technical','⚒'],['kids-education-training','Kids, Education & Training','✎'],['retail-wholesale-commerce','Retail, Wholesale & Commerce','▣']
].map(([key,name,icon])=>({key,name,icon}));
