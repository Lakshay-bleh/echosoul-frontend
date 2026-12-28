# EchoSoul

**An AI companion that remembers you.** Build a companion with its own personality, talk to it, and it keeps the thread across conversations.

![EchoSoul's home page](docs/home.webp)

**[Open the live site](https://echosoul-frontend.vercel.app)**

This is the web app. The API, database and memory search live in a separate NestJS service that isn't public.

## What's inside

- **Chat** with companions you create, train and shape from templates
- **Memories**: a photo gallery and time capsules the companion can draw on
- **Journal** and wellbeing pages, with a crisis page that points to real help
- **Dashboard** with activity, tone over time and a map of your connections
- Sign-in with Firebase, role-based access, Spotify and Razorpay settings

## Built with

Next.js 15, React 19, TypeScript, Tailwind CSS 4, TanStack Query and Firebase Auth.

The browser only ever talks to its own `/v1` address. A server route ([`src/app/v1`](src/app/v1)) passes those calls to the API, so the API's address stays out of the client.

## Run it

```sh
npm install
cp .env.example .env.local   # add your Firebase web keys
npm run dev                  # http://localhost:3001
```

Pages that need data also need the API. Point `AI_DEV_API_ORIGIN` at it.
