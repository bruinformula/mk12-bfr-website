/// <reference types="vite/client" />

/** Subteam text from the database, vite.config.ts fills it in */
declare const __SUBTEAMS__: {
    id: string;
    content: {
        blurb: string;
        photo?: { src: string; alt: string };
        makes: string;
        organized: string;
        parts: { name: string; text: string }[];
        steps: { title: string; text: string; photo?: { src: string; alt: string } }[];
        leads?: { name: string; role: string; photo?: { src: string; alt: string } }[];
        friends: { team: string; text: string }[];
    };
}[];