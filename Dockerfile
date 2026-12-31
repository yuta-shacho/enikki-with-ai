# Web を本番用にビルドして、手元で動かす。本番の Cloudflare Workers では使わない（docs/dev-environment.md の2章と6章）
FROM ghcr.io/jdx/mise:2026.10.4-debian

# Node.js 26 が libatomic を使う
RUN apt-get update && apt-get install -y --no-install-recommends libatomic1 && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --uid 1000 app && mkdir /app && chown -R app /app /mise
USER app
WORKDIR /app
ENV MISE_TRUSTED_CONFIG_PATHS=/app

# Node.js と pnpm のバージョンは、手元と同じファイルから読む
COPY --chown=app .node-version mise.toml package.json ./
RUN mise install

# 依存を先に入れて、コードだけ変えたときのビルドを速くする
COPY --chown=app pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=app web/package.json web/
COPY --chown=app cli/package.json cli/
# 取ってきたパッケージは次のビルドで使い回し、イメージには残さない
RUN --mount=type=cache,target=/pnpm-store,uid=1000 pnpm install --frozen-lockfile --store-dir /pnpm-store

COPY --chown=app . .
WORKDIR /app/web
# 先に作っておかないと、volume の持ち主が root になって書き込めない
RUN pnpm exec vp build && mkdir -p .void/v3

# ログインの値がないと、どの画面も 500 になるので、仮の値を入れておく。手元の web/.env があれば、docker-compose.yml が本物の値を渡す
RUN printf 'AUTH_%s=dummy\n' GITHUB_CLIENT_ID GITHUB_CLIENT_SECRET GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET > .env

EXPOSE 5173
# BETTER_AUTH_SECRET がなくても、どの画面も 500 になる。最初に起動したときに作る
CMD ["sh", "-c", "grep -q ^BETTER_AUTH_SECRET= .env || echo \"BETTER_AUTH_SECRET=$(head -c 32 /dev/urandom | base64)\" >> .env; pnpm exec void db migrate && exec pnpm exec vp preview --host 0.0.0.0 --port 5173"]
