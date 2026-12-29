import { Content } from '../app/shared/content';

// Draft wording, for SKNLY to approve. Prices of the skin session are from its Instagram.
export const content: Content = {
  name: 'SKNLY',
  description:
    'Dresses, suits and skincare from SKNLY in Lavington, Nairobi. Shop online or visit us.',
  menu: [
    { label: 'New in', path: '/collections/new' },
    { label: 'Dresses', path: '/shop/dresses' },
    { label: 'Suits & sets', path: '/shop/suits-sets' },
    { label: 'Skincare', path: '/shop/skincare' },
    { label: 'Lip care', path: '/shop/lip-care' },
    { label: 'Skin sessions', path: '/', fragment: 'skin-sessions' },
  ],
  social: [
    { label: 'Instagram', url: 'https://www.instagram.com/sknlyke/' },
    { label: 'Facebook', url: 'https://www.facebook.com/SKNLYKE' },
  ],
  collections: [
    { slug: 'new', name: 'New in', from: 'new' },
    { slug: 'best-sellers', name: 'Best sellers', from: 'best-sellers' },
    { slug: 'acne', name: 'Acne and blemishes', from: { tag: 'concern-acne' } },
    { slug: 'dryness', name: 'Dryness', from: { tag: 'concern-dryness' } },
    { slug: 'dullness', name: 'Dullness', from: { tag: 'concern-dullness' } },
    { slug: 'sun', name: 'Sun protection', from: { tag: 'concern-sun-damage' } },
    { slug: 'fine-lines', name: 'Fine lines', from: { tag: 'concern-ageing' } },
  ],
  home: [
    {
      type: 'rail',
      heading: 'Dresses for weddings, church and Sunday brunch',
      text: 'Most come in one or two sizes only, so look for yours first.',
      button: { label: 'Shop dresses', to: '/shop/dresses' },
      category: 'Dresses',
      first: ['SK-088', 'SK-086', 'SK-073', 'SK-069', 'SK-092', 'SK-097', 'SK-084', 'SK-090'],
    },
    {
      type: 'categories',
      heading: 'Shop by category',
      pictures: {
        Skincare: 'SKN-005',
        'Lip Care': 'SKN-009',
        Dresses: 'SK-095',
        'Suits & Sets': 'SK-116',
      },
    },
    { type: 'products', heading: 'New in', collection: 'new' },
    {
      type: 'collections',
      heading: 'What would you like help with?',
      text: 'Skincare, by what it is made for.',
      collections: ['acne', 'dryness', 'dullness', 'sun', 'fine-lines'],
    },
    { type: 'products', heading: 'Best sellers', collection: 'best-sellers' },
    {
      type: 'feature',
      id: 'skin-sessions',
      heading: 'Not sure what your skin needs?',
      text: 'Come for a skincare session. It starts with a K95 skin analysis, which takes about 10 minutes. A session is KSh 5,000, and you can spend that on products.',
      button: {
        label: 'Book on WhatsApp',
        to: { whatsapp: 'Hello SKNLY, I would like to book a skincare session.' },
      },
    },
    {
      type: 'visit',
      heading: 'Try it on in Lavington',
      text: 'See the clothes and skincare at our shop, or collect your order there for free.',
    },
  ],
};
