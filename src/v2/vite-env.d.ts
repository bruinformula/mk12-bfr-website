/// <reference types="vite/client" />

/** Subteam text from the database, vite.config.ts fills it in */
declare const __SUBTEAMS__: {
    id: string;
    content: {
        blurb: string;
        makes: string;
        organized: string;
        parts: { name: string; text: string }[];
        steps: { title: string; text: string }[];
        friends: { team: string; text: string }[];
    };
}[];