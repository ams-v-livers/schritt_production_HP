# しゅりっとプロダクション / 公式HP CMS連携

このブランチは本番 `main` 未適用です。
管理画面（個人Git）`schritt_production_admin` のSupabase編集結果を、公開HPが**読み取り専用**で表示するための変更です。

## 設定
1. ADMIN側 `supabase/schema.sql` をSupabaseに適用して管理アカウントを登録。
2. ADMINから既存公式データを初回保存し、Supabaseの `cms_public_state` を作成。
3. このリポジトリの `cms-config.js` にSupabaseのURLと **publishable key** を設定。
4. **公開確認後にのみ** `active: true` に変更。
5. ライバー名・プロフィール・公開/非公開・画像拡大/位置・背景・TOP・NEWS・イベントを確認。

`active:false` では従来の `data.js` のみ表示。
`active:true` でCMS取得成功時は公開スナップショットに切替。
CMS障害時に非公開化された旧ライバーが静的データから復活しないよう、管理対象部分はfail-closedで非表示にします。

**GitHubアカウントが変わっても**Supabase URLが同じなら連携は継続可能です。
ブラウザへSupabaseのsecret/service_roleキーを置かないでください。
公式HPからADMINへのリンクは追加していません。
