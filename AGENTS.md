<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# CreatorBio — architecture rules

- Stack is TanStack Start (React 19 + Tailwind v4), not Next.js: the platform does not support Next.js. Implement every feature with TanStack Router/Start conventions (routes under `src/routes`, server logic in `createServerFn`).
- Single-admin app: public sign-up is disabled at the auth provider. The first-run form on `/login` requires the server-only `CREATORBIO_ADMIN_SETUP_SECRET` before `createAdminAccount` can use service-role access, and setup is rejected once any profile exists; never add a public registration path.
- Public bio data (`/$username`, sitemap) is read server-side via publishable-key clients with anon SELECT policies — never the admin client for reads. The admin client is only loaded inside handlers for signing avatar URLs.
- Avatar and product images live in the private `avatars` bucket, stored as paths in the database. Render via 7-day signed URLs (browser uses the owner policy; the public-page server fn uses the admin client). Never switch the bucket to public — the workspace blocks it.
- Live preview in the dashboard is fed by `PreviewDraftProvider`: editor pages push draft state while typing; queries are invalidated on save. The preview renders the shared `BioPage` component with `interactive={false}`.
- Analytics aggregation must go through the `profile_analytics` RPC (security invoker, owner-scoped by RLS) — do not fetch raw event rows to the client.
- Design system lives only in `src/styles.css` (oklch tokens); never hardcode color utilities in components. Data-driven bio theming uses the presets in `src/lib/theme.ts` as inline styles.
- Optional profile background videos use a dedicated private bucket with owner-UID-scoped storage policies; public bio pages receive short-lived signed URLs rather than public bucket access.
- Public video URLs must only be signed when the stored object path is scoped to the profile owner; check this before privileged storage access to prevent cross-profile disclosure.
