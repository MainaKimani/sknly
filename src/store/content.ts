import { Content } from '../app/shared/content';

// Draft wording, for SKNLY to approve. Prices of the skin session are from its Instagram.
export const content: Content = {
  name: 'SKNLY',
  description:
    'Dresses, suits and skincare from SKNLY in Lavington, Nairobi. Shop online or visit us.',
  menu: [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'New in', path: '/collections/new' },
    { label: 'Dresses', path: '/shop/dresses' },
    { label: 'Suits & sets', path: '/shop/suits-sets' },
    { label: 'Skincare', path: '/shop/skincare' },
    { label: 'Lip care', path: '/shop/lip-care' },
    { label: 'Salon', path: '/salon' },
    { label: 'Skin sessions', path: '/skin-sessions' },
  ],
  strip: 'Covo Square, Lavington',
  footer: {
    links: [
      { label: 'About SKNLY', path: '/about' },
      { label: 'Skin guide', path: '/skin-guide' },
      { label: 'Contact', path: '/contact' },
      { label: 'Questions', path: '/faqs' },
      { label: 'Delivery & returns', path: '/delivery-returns' },
      { label: 'Privacy', path: '/privacy' },
      { label: 'Terms', path: '/terms' },
    ],
    help: 'A question about a size, your skin or an order?',
  },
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
  // The pictures in /campaign were made with AI, until SKNLY sends its own.
  banners: {
    '/shop': {
      brow: 'Shop',
      text: 'Dresses, suits, skincare and lip care, from our shop in Lavington.',
      photo: '/campaign/cleansers.webp',
    },
    '/collections/new': {
      brow: 'Just arrived',
      text: 'The latest clothes and skincare in the shop.',
      photo: '/campaign/dresses.webp',
      focus: '50% 14%',
    },
    '/shop/dresses': {
      brow: 'Clothes',
      text: 'For weddings, church, brunch and the office. Most come in one or two sizes only.',
      photo: '/campaign/dresses.webp',
      focus: '50% 14%',
    },
    '/shop/suits-sets': {
      brow: 'Clothes',
      text: 'Pieces that go together, so that the outfit is already chosen.',
      photo: '/campaign/dresses.webp',
      focus: '50% 14%',
    },
    '/shop/skincare': {
      brow: 'Skincare',
      text: 'Cleansers, toners, masks, creams and sunscreen, chosen for melanin-rich skin.',
      photo: '/campaign/skincare.webp',
    },
    '/shop/lip-care': {
      brow: 'Skincare',
      text: 'Balms and care for soft lips.',
      photo: '/campaign/cleansers.webp',
      focus: '80% 60%',
    },
  },
  home: [
    {
      type: 'hero',
      label: 'What we do',
      slides: [
        {
          name: 'Skincare products',
          brow: 'Curated skincare',
          heading: 'Skincare for radiant, melanin-rich skin.',
          text: 'Cleansers, toners, masks and sunscreen, and a skin therapist to ask.',
          button: { label: 'Shop skincare', to: '/shop/skincare' },
          more: { label: 'Take the skin guide', to: '/skin-guide' },
          photo: '/campaign/skincare-portrait.webp',
          focus: '72% 20%',
        },
        {
          name: 'K95 skin analysis',
          brow: 'Covo Square, Lavington',
          heading: 'K95 skin analysis and guided consultation.',
          text: 'A K95 skin scan takes about 10 minutes. Then our skin therapist goes through it with you.',
          button: { label: 'Book a session', to: '/skin-sessions#book' },
          more: { label: 'How it works', to: '/skin-sessions' },
          photo: '/campaign/skin-sessions.webp',
          focus: '50% 50%',
          dark: true,
        },
        {
          name: 'Clothing & dresses',
          brow: 'Ready to wear',
          heading: 'Clothing, occasion dresses, and quiet poise.',
          text: 'Most come in one or two sizes only, so look for yours first.',
          button: { label: 'Shop dresses', to: '/shop/dresses' },
          // Until there are accessories in Blendy to link to.
          more: {
            label: 'Ask about hats and bags',
            to: { whatsapp: 'Hello SKNLY, which accessories do you have at the moment?' },
          },
          photo: '/campaign/dresses.webp',
          focus: '60% 18%',
        },
      ],
    },
    {
      type: 'facts',
      facts: ['K95 skin scans', 'Chosen for melanin-rich skin', 'Free to collect in Lavington'],
    },
    {
      type: 'categories',
      brow: 'The boutique',
      heading: 'Explore by *category*',
      pictures: {
        Dresses: 'SK-093',
        'Suits & Sets': 'SK-116',
        Skincare: 'SKN-004',
        'Lip Care': 'SKN-009-PINK',
      },
    },
    {
      type: 'products',
      brow: 'Just arrived',
      heading: 'New *pieces & skincare*',
      collection: 'new',
      tinted: true,
    },
    {
      type: 'feature',
      id: 'skin-sessions',
      brow: 'Lavington, by appointment',
      heading: 'Start with *clarity*, not guesswork.',
      text: 'Start with a K95 skin scan at our shop. A session is KSh 5,000, and you can spend that on products.',
      points: ['Moisture', 'Sun damage', 'Pores', 'Skin barrier'],
      button: { label: 'Book a session', to: '/skin-sessions#book' },
      more: { label: 'See how it works', to: '/skin-sessions' },
      photo: '/campaign/skin-sessions.webp',
      focus: '10% 50%',
      dark: true,
    },
    {
      type: 'spread',
      label: 'Clothes and the salon',
      items: [
        {
          photo: '/campaign/dresses.webp',
          focus: '50% 12%',
          brow: 'Clothes',
          heading: 'Dresses and suits',
          text: 'For weddings, church, brunch and the office. Try them on in Lavington.',
          link: { label: 'Shop dresses', to: '/shop/dresses' },
        },
        {
          photo: '/campaign/salon.webp',
          focus: '20% 50%',
          brow: 'Salon',
          heading: 'Facials, manicures and pedicures',
          text: 'By appointment, at our shop in Lavington.',
          link: { label: 'See the salon', to: '/salon' },
        },
      ],
    },
    {
      type: 'collections',
      heading: 'What would you like help with?',
      text: 'Skincare, by what it is made for.',
      collections: ['acne', 'dryness', 'dullness', 'sun', 'fine-lines'],
    },
    {
      type: 'products',
      brow: 'What others choose',
      heading: 'Most *loved*',
      collection: 'best-sellers',
      tinted: true,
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
          type: 'feature',
          id: 'top',
          brow: 'Beauty and spa',
          heading: 'Restorative facials, manicures and pedicures',
          text: 'Take an hour for yourself at Covo Square, in the same place as the clothes and skincare. By appointment.',
          button: { label: 'Book a treatment', to: '/salon#book' },
          photo: '/campaign/salon.webp',
          focus: '20% 50%',
        },
        {
          type: 'services',
          heading: 'Treatments',
          text: 'Prices, how long each one takes, and what it includes.',
          category: 'Spa',
          page: '/salon',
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
          brow: 'By appointment',
          heading: 'Having more than one?',
          text: 'Choose them together, and we do them one after the other.',
          category: 'Spa',
          message: 'I would like to book a salon appointment.',
          more: { label: 'About skin scans', to: '/skin-sessions' },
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
          type: 'feature',
          id: 'top',
          brow: 'Skin sessions',
          heading: '10-minute K95 skin analysis and consultation',
          text: 'Replace guesswork with clarity. A scan of your face, and advice from our skin therapist. A session is KSh 5,000, and you can spend that on products.',
          button: { label: 'Book a session', to: '/skin-sessions#book' },
          more: { label: 'Take the skin guide', to: '/skin-guide' },
          photo: '/campaign/skin-sessions.webp',
          focus: '35% 50%',
          dark: true,
        },
        {
          type: 'steps',
          brow: 'How it works',
          heading: 'Your consultation, in four steps',
          steps: [
            {
              heading: 'A private talk',
              text: 'Tell us what you use now, and what you would like to change.',
            },
            {
              heading: 'K95 facial scan',
              text: 'The K95 machine looks at moisture, sun damage, pores and the skin barrier. It takes about 10 minutes.',
            },
            {
              heading: 'Therapist review',
              text: 'Our skin therapist goes through them with you, and answers your questions.',
            },
            {
              heading: 'Your own routine',
              text: 'You choose together, and the KSh 5,000 you paid goes towards them.',
            },
          ],
          note: 'A session is advice about skincare. It is not a medical diagnosis.',
        },
        {
          type: 'booking',
          brow: 'Reservations',
          heading: 'Choose a time that suits you',
          text: 'Sessions are at Covo Square, 2nd Floor, Gitanga Road, Lavington.',
          category: 'Skin sessions',
          message: 'I would like to book a skincare session.',
          more: { label: 'Browse skincare', to: '/shop/skincare' },
        },
      ],
    },
    {
      slug: 'skin-guide',
      title: 'Skin guide',
      description: 'Three questions, and SKNLY skincare to start with.',
      sections: [
        {
          type: 'guide',
          heading: 'Skin guide',
          questions: [
            {
              question: 'How does your skin usually feel by midday?',
              answers: [
                { label: 'Dry or tight', note: 'It asks for moisture', collection: 'dryness' },
                {
                  label: 'Shiny',
                  note: 'It asks for a gentle, thorough cleanse',
                  collection: 'acne',
                },
                {
                  label: 'Tired or dull',
                  note: 'It asks for a little glow',
                  collection: 'dullness',
                },
                {
                  label: 'Comfortable',
                  note: 'Keep it that way with sunscreen',
                  collection: 'sun',
                },
              ],
            },
            {
              question: 'How much sun do you get on most days?',
              answers: [
                { label: 'A lot', note: 'Outdoors, or driving', collection: 'sun' },
                { label: 'Some', note: 'Going to work and back', collection: 'sun' },
                {
                  label: 'Very little',
                  note: 'Indoors for most of the day',
                  collection: 'dullness',
                },
              ],
            },
            {
              question: 'What would you most like to change?',
              answers: [
                { label: 'Acne and blemishes', note: 'Fewer, and calmer', collection: 'acne' },
                { label: 'Dryness', note: 'Softer skin that stays moist', collection: 'dryness' },
                { label: 'Dullness', note: 'A brighter, even look', collection: 'dullness' },
                { label: 'Fine lines', note: 'Firmer, smoother skin', collection: 'fine-lines' },
              ],
            },
          ],
          note: 'This is help with choosing, and not a medical diagnosis or a skin scan. Your answers stay on your phone or computer.',
          result:
            'These suit what you told us. For a closer look at your skin, come for a K95 scan.',
          link: { label: 'Book a skin session', to: '/skin-sessions#book' },
        },
      ],
    },
    {
      slug: 'about',
      title: 'About',
      description: 'Skincare, clothes and a salon under one roof in Lavington, Nairobi.',
      sections: [
        {
          type: 'feature',
          id: 'top',
          brow: 'About SKNLY',
          heading: 'Everything a woman needs, under one roof',
          text: 'SKNLY began with about three years of research and sourcing in South Korea, China and Nairobi. Today our shop in Lavington has skincare, clothes, a salon and a skin therapist.',
          button: { label: 'Shop everything', to: '/shop' },
          more: { label: 'Book a skin session', to: '/skin-sessions#book' },
          photo: '/campaign/cleansers.webp',
        },
        {
          type: 'visit',
          heading: 'Come and see us',
          text: 'Try on the clothes, ask about skincare, or collect your order for free.',
        },
      ],
    },
    // Only what the store and Blendy really do is stated here. The rest is for SKNLY to decide, and
    // a lawyer should read the privacy and terms pages before launch.
    {
      slug: 'delivery-returns',
      title: 'Delivery and returns',
      description: 'Where SKNLY delivers, what it costs, and what to do if something is not right.',
      sections: [
        {
          type: 'words',
          heading: 'Delivery and returns',
          text: 'Where we deliver, what it costs, and what to do if something is not right.',
          parts: [
            {
              heading: 'What delivery costs',
              text: ['Choose your area at checkout, and the fee is added before you pay.'],
              areas: true,
            },
            {
              heading: 'How long it takes',
              text: [
                'We confirm your order after checking that everything is there. You get an email when it is on its way, with the rider or courier, or when it is ready to collect.',
              ],
              undecided:
                'How long delivery takes in each area, the time to order by for the same day, and which courier goes outside Nairobi.',
            },
            {
              heading: 'Collecting it',
              text: [
                'Collecting from our shop is free. Wait for the email that says it is ready, and bring your order number.',
              ],
              undecided: 'How long an order is kept for you.',
            },
            {
              heading: 'If something is wrong',
              text: [
                'If something is missing, damaged or not what you ordered, message us with your order number and a photo.',
              ],
              undecided: 'How soon to tell us, and who pays to send it back.',
              link: {
                label: 'Message us on WhatsApp',
                to: { whatsapp: 'Hello SKNLY, something is not right with my order.' },
              },
            },
            {
              heading: 'Returns and exchanges',
              text: [
                'Many of our clothes come in one or two sizes only, so ask us about the size before you order, or try it on at the shop.',
              ],
              undecided:
                'Whether clothes can be returned or exchanged, within how many days and in what condition, and whether opened skincare and lip care can.',
            },
            {
              heading: 'Refunds',
              text: ['We will tell you when your money has been sent back.'],
              undecided:
                'How refunds are sent, how long they take, and whether the delivery fee is included.',
            },
          ],
        },
      ],
    },
    {
      slug: 'faqs',
      title: 'Questions',
      description: 'Ordering, paying, delivery, skin sessions and accounts at SKNLY.',
      sections: [
        {
          type: 'words',
          heading: 'Questions and answers',
          text: 'If yours is not here, ask us on WhatsApp.',
          folded: true,
          parts: [
            {
              heading: 'How do I pay?',
              text: [
                'By M-Pesa. We send a request to your phone, and you enter your PIN there. We never ask you for your PIN. When paying on delivery is possible, checkout offers it.',
              ],
            },
            {
              heading: 'I closed the page before paying. Is my order lost?',
              text: [
                'An order that is not paid within 30 minutes is cancelled by itself, and nothing is charged. Order again if you still want it.',
              ],
            },
            {
              heading: 'Do I need an account?',
              text: [
                'No. With one, you see your orders in one place, and checkout fills in your details and address.',
              ],
              link: { label: 'Create an account', to: '/account/new' },
            },
            {
              heading: 'Where is my order?',
              text: [
                'Open the link in the email about your order. It shows each step, and who brings it once it is on its way.',
              ],
            },
            {
              heading: 'Where do you deliver, and for how much?',
              text: [],
              areas: true,
              link: { label: 'More about delivery', to: '/delivery-returns' },
            },
            {
              heading: 'Can I try clothes on first?',
              text: ['Yes, at our shop in Lavington.'],
              link: { label: 'How to find us', to: '/contact' },
            },
            {
              heading: 'What happens in a skin session?',
              text: [
                'A talk about your skin, a K95 scan of about 10 minutes, and advice from our skin therapist. It costs KSh 5,000, which you can spend on products. It is advice about skincare, and not a medical diagnosis.',
              ],
              link: { label: 'About skin sessions', to: '/skin-sessions' },
            },
            {
              heading: 'Can I move or cancel a booking?',
              text: ['Yes, with the link in the email about your booking, or message us.'],
              undecided: 'How late a booking can be moved or cancelled.',
            },
            {
              heading: 'Can I return something?',
              text: [],
              link: { label: 'See delivery and returns', to: '/delivery-returns' },
            },
          ],
        },
      ],
    },
    {
      slug: 'privacy',
      title: 'Privacy',
      description: 'What SKNLY keeps about you when you order, book or open an account, and why.',
      sections: [
        {
          type: 'words',
          heading: 'Privacy',
          text: 'What we keep about you, why, and what you can ask of us.',
          parts: [
            {
              heading: 'What we keep',
              text: [],
              list: [
                'When you order: your name, phone number, email, delivery address, what you bought and how it was paid.',
                'When you book: your name, phone number and email, the treatment, the time, and anything you add as a note.',
                'When you open an account: your name, phone number, email, saved addresses and orders. Your password is stored scrambled, so nobody can read it.',
                'When you pay by M-Pesa: the number that paid, the amount and the M-Pesa receipt. We never see your PIN.',
              ],
            },
            {
              heading: 'What we use it for',
              text: [
                'To prepare and deliver your order, keep your booking, email you about them, answer your questions, and keep the records that a business must.',
              ],
              undecided: 'Whether we will also send offers or news. We would ask you first.',
            },
            {
              heading: 'Who else sees it',
              text: [],
              list: [
                'Blendy, the system that runs our shop, stores it for us.',
                'Safaricom handles M-Pesa payments.',
                'The rider or courier gets what they need to reach you.',
              ],
              undecided: 'Which courier we use, and in which country the information is stored.',
            },
            {
              heading: 'On your phone or computer',
              text: [
                'Your bag is kept in your own browser. If you sign in, a cookie keeps you signed in for up to 60 days, or until you sign out. Your answers in the skin guide stay on your device. We do not use advertising or tracking cookies.',
              ],
            },
            {
              heading: 'Skin scans',
              text: ['This website does not show or store the results of K95 scans.'],
              undecided: 'What the shop keeps of a scan, where, and for how long.',
            },
            {
              heading: 'How long we keep it',
              text: [
                'You can close your account at any time, on its page. That removes the account and its saved addresses. The records of what you bought stay with us.',
              ],
              undecided: 'For how many years records of orders and bookings are kept.',
            },
            {
              heading: 'Your rights',
              text: [
                'Under Kenya’s Data Protection Act, 2019, you can ask what we hold about you, have it corrected or deleted, and object to how it is used. You can also complain to the Office of the Data Protection Commissioner.',
              ],
              undecided:
                'Who at SKNLY answers these requests, and our registration with the Commissioner.',
              link: { label: 'Contact us', to: '/contact' },
            },
          ],
        },
      ],
    },
    {
      slug: 'terms',
      title: 'Terms',
      description: 'What you and SKNLY agree to when you order or book.',
      sections: [
        {
          type: 'words',
          heading: 'Terms',
          text: 'What you and we agree to when you order or book here.',
          parts: [
            {
              heading: 'Who we are',
              text: [
                'This store is run by SKNLY, at Covo Square, 2nd Floor, Gitanga Road, Lavington, Nairobi.',
              ],
              undecided:
                'The registered name of the business, its registration number, and the suite.',
            },
            {
              heading: 'Orders',
              text: [
                'We confirm each order after checking that everything is there. If something is not, we contact you.',
                'An order to be paid by M-Pesa is cancelled if it is not paid within 30 minutes.',
              ],
            },
            {
              heading: 'Prices and payment',
              text: [
                'Prices are in Kenya shillings. You see the total, with delivery, before you pay. You pay by M-Pesa, or on delivery where checkout offers it.',
              ],
              undecided: 'Whether prices include VAT.',
            },
            {
              heading: 'Delivery, returns and refunds',
              text: ['These have a page of their own, which is part of these terms.'],
              link: { label: 'Delivery and returns', to: '/delivery-returns' },
            },
            {
              heading: 'Bookings',
              text: [
                'A booking may need a deposit. If so, you see how much before you book, and your time is kept once it is paid.',
              ],
              undecided:
                'What happens to a deposit, or to the KSh 5,000 for a skin session, if somebody cancels late or does not come, and how long the KSh 5,000 can be spent on products.',
            },
            {
              heading: 'Skincare advice',
              text: [
                'Our skin guide, scans and sessions are advice about skincare, and not a medical diagnosis. Read what is in a product before using it, and see a doctor about a skin condition or a reaction.',
              ],
            },
            {
              heading: 'Your account',
              text: [
                'Keep your password to yourself, and tell us if you think somebody else uses your account.',
              ],
            },
            {
              heading: 'The law',
              text: [
                'The laws of Kenya apply. Nothing here takes away the rights that they give you as a customer.',
              ],
            },
          ],
        },
      ],
    },
    {
      slug: 'contact',
      title: 'Contact',
      description: 'Message, call or visit SKNLY at Covo Square, Lavington, Nairobi.',
      sections: [
        {
          type: 'contact',
          heading: 'Talk to us',
          text: 'About a size, your skin, a booking or an order. If it is about an order, have its number ready.',
          undecided: 'The days and hours that the shop is open.',
        },
        {
          type: 'visit',
          heading: 'Come and see us',
          text: 'Try on the clothes, ask about skincare, or collect your order for free.',
        },
      ],
    },
  ],
};
