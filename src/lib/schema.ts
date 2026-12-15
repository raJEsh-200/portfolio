import { z } from 'zod';

// Text that can be translated. English is required; other languages are optional
// and fall back to English (with a build warning) when missing.
export const Localized = z
  .object({
    en: z.string().min(1),
    zh: z.string().min(1).optional(),
    ja: z.string().min(1).optional(),
    ko: z.string().min(1).optional(),
  })
  .strict();

const YearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'use the format YYYY-MM');
const Year = z.string().regex(/^\d{4}$/, 'use the format YYYY');
const OptionalUrl = z.union([z.literal(''), z.url()]);

export const Profile = z
  .object({
    name: z.string().min(1),
    initials: z.string().min(1).max(3),
    headline: Localized,
    subline: Localized,
    tags: z.array(Localized).max(4),
    about: z.array(Localized).min(1),
    research: z.array(z.object({ title: Localized, text: Localized }).strict()),
    contactIntro: Localized,
    photo: z.string().nullable(),
  })
  .strict();

export const Experience = z.array(
  z
    .object({
      company: z.string().min(1),
      location: z.string().min(1),
      roles: z
        .array(
          z
            .object({
              title: z.string().min(1),
              start: YearMonth,
              end: YearMonth.nullable(),
              tech: z.array(z.string().min(1)),
              highlights: z.array(Localized),
            })
            .strict(),
        )
        .min(1),
    })
    .strict(),
);

export const Education = z.array(
  z
    .object({
      degree: Localized,
      institute: z.string().min(1),
      start: Year,
      end: Year.nullable(),
    })
    .strict(),
);

export const Skills = z.array(
  z.object({ group: Localized, items: z.array(z.string().min(1)).min(1) }).strict(),
);

export const Certifications = z.array(
  z
    .object({
      name: z.string().min(1),
      issuer: z.string().min(1),
      date: YearMonth,
      expires: YearMonth.nullable().optional(),
      url: OptionalUrl.optional(),
    })
    .strict(),
);

export const Projects = z.array(
  z
    .object({
      title: Localized,
      description: Localized,
      tools: z.array(z.string().min(1)),
      url: OptionalUrl.optional(),
    })
    .strict(),
);

export const Publications = z.array(
  z
    .object({
      title: z.string().min(1),
      venue: z.string().min(1),
      year: Year,
      url: OptionalUrl.optional(),
    })
    .strict(),
);

export const Links = z
  .object({
    github: OptionalUrl,
    linkedin: OptionalUrl,
    scholar: OptionalUrl,
    orcid: OptionalUrl,
    cvFile: z.string().min(1),
  })
  .strict();
