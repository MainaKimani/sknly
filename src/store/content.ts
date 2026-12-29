import { Content } from '../app/shared/content';

// Draft wording, for SKNLY to approve. Prices of the skin session are from its Instagram.
export const content: Content = {
  name: 'SKNLY',
  description:
    'Dresses, suits and skincare from SKNLY in Lavington, Nairobi. Shop online or visit us.',
  menu: [
    { label: 'Shop', path: '/shop' },
    { label: 'New in', path: '/collections/new' },
    { label: 'Dresses', path: '/shop/dresses' },
    { label: 'Suits & sets', path: '/shop/suits-sets' },
    { label: 'Skincare', path: '/shop/skincare' },
    { label: 'Lip care', path: '/shop/lip-care' },
    { label: 'Salon', path: '/salon' },
    { label: 'Skin sessions', path: '/skin-sessions' },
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
      type: 'hero',
      label: 'What we do',
      slides: [
        {
          heading: 'Dresses for weddings, church and brunch',
          text: 'Most come in one or two sizes only, so look for yours first.',
          button: { label: 'Shop dresses', to: '/shop/dresses' },
          // The burgundy ruffle dress, SK-097, with its wall made pink.
          photo: '/slides/burgundy-on-pink.jpg',
          wall: '#f8c0d7',
        },
        {
          heading: 'Facials, manicures and pedicures',
          text: 'Our salon is in Lavington, and takes you by appointment.',
          button: { label: 'See the salon', to: '/salon' },
          // Until SKNLY sends a photo of the salon.
          photo: 'SKN-004',
          wall: '#f3cfe9',
          fit: 'whole',
        },
        {
          heading: 'Bags, shoes and hats to finish the look',
          text: 'Tell us what you are wearing, and we will show you what goes with it.',
          // Until there are accessories in Blendy to link to.
          button: {
            label: 'Ask on WhatsApp',
            to: { whatsapp: 'Hello SKNLY, which accessories do you have at the moment?' },
          },
          photo: 'SK-114',
          wall: '#fde3ee',
          fit: 'cut-out',
        },
      ],
    },
    {
      type: 'categories',
      heading: 'Shop by category',
      pictures: {
        Dresses: 'SK-093',
        'Suits & Sets': 'SK-116',
        Skincare: 'SKN-004',
      },
    },
    { type: 'products', heading: 'New in', collection: 'new' },
    {
      type: 'services',
      heading: 'At the salon',
      text: 'By appointment, at our shop in Lavington.',
      category: 'Spa',
      page: '/salon',
      art: '/hibiscus.svg',
      more: { label: 'About the salon', to: '/salon' },
    },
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
      button: { label: 'See how a session works', to: '/skin-sessions' },
    },
    {
      type: 'visit',
      heading: 'Try it on in Lavington',
      text: 'See the clothes and skincare at our shop, or collect your order there for free.',
    },
  ],
  pages: [
    {
      slug: 'salon',
      title: 'Salon',
      description:
        'Facials, manicures and pedicures by appointment at SKNLY in Lavington, Nairobi.',
      sections: [
        {
          type: 'services',
          heading: 'The salon',
          text: 'Facials, manicures and pedicures, by appointment.',
          category: 'Spa',
          page: '/salon',
          art: '/hibiscus.svg',
          // What is usual for these treatments, until SKNLY says exactly what it does.
          about: {
            'SVC-001': {
              text: 'A full treatment for your face by our skin therapist, who first looks at your skin and asks what bothers you.',
              includes: [
                'Cleansing',
                'Exfoliation',
                'Face massage',
                'Mask',
                'Moisturiser and sunscreen',
              ],
              note: 'Come without make-up if you can. Tell us about allergies, and products that sting.',
            },
            'SVC-002': {
              text: 'Your hands and nails tidied, softened and polished.',
              includes: ['Shaping', 'Cuticle care', 'Hand massage', 'Polish in your colour'],
              note: 'Leave a few minutes at the end for the polish to dry.',
            },
            'SVC-003': {
              text: 'A soak and scrub for tired feet, with the nails done to match.',
              includes: [
                'Foot soak',
                'Exfoliation',
                'Shaping',
                'Cuticle care',
                'Polish in your colour',
              ],
              note: 'Wear open shoes, so that the polish is safe on the way home.',
            },
          },
        },
        {
          type: 'booking',
          heading: 'Book a treatment',
          text: 'Choose one or more, and we do them one after the other.',
          category: 'Spa',
          message: 'I would like to book a salon appointment.',
        },
        {
          type: 'feature',
          id: 'skin-sessions',
          heading: 'Not sure what your skin needs?',
          text: 'A skincare session starts with a scan of your face, and ends with products chosen for you.',
          button: { label: 'See how a session works', to: '/skin-sessions' },
        },
        {
          type: 'visit',
          heading: 'Where to find us',
          text: 'The salon is in our shop, next to the clothes and skincare.',
        },
      ],
    },
    {
      slug: 'skin-sessions',
      title: 'Skin sessions',
      description:
        'A K95 skin scan and advice from a skin therapist at SKNLY in Lavington, Nairobi. KSh 5,000, to spend on products.',
      sections: [
        {
          type: 'hero',
          label: 'Skin sessions',
          slides: [
            {
              heading: 'Find out what your skin needs',
              text: 'A skin scan, and advice from our skin therapist. A session is KSh 5,000, and you can spend that on products.',
              button: { label: 'Book a session', to: '/skin-sessions#book' },
              photo: 'SKN-007',
              wall: '#fbd3ea',
              fit: 'whole',
            },
          ],
        },
        {
          type: 'steps',
          heading: 'What happens in a session',
          steps: [
            {
              heading: 'A scan of your face',
              text: 'The K95 machine looks at moisture, sun damage, pores and the skin barrier. It takes about 10 minutes.',
            },
            {
              heading: 'A talk about the results',
              text: 'Our skin therapist goes through them with you, and answers your questions.',
            },
            {
              heading: 'Products that suit you',
              text: 'You choose together, and the KSh 5,000 you paid goes towards them.',
            },
          ],
          note: 'A session is advice about skincare. It is not a medical diagnosis.',
        },
        {
          type: 'booking',
          heading: 'Book your session',
          text: 'Choose a day and time that suit you.',
          category: 'Skin sessions',
          message: 'I would like to book a skincare session.',
        },
        {
          type: 'collections',
          heading: 'Know what you are looking for?',
          text: 'Skincare, by what it is made for.',
          collections: ['acne', 'dryness', 'dullness', 'sun', 'fine-lines'],
        },
        {
          type: 'visit',
          heading: 'Where to find us',
          text: 'Sessions are at our shop, by appointment.',
        },
      ],
    },
  ],
};
