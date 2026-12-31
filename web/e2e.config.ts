import { claudeCode } from "@e2e-dev/acp";
import { web } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";

export default {
  tests: "e2e/**/*.e2e.ts",
  // CI の既定は1回やり直す設定で、たまに落ちるテストに気づけない
  retries: 0,
  agents: {
    default: {
      executor: claudeCode({
        model: "sonnet",
        // 付いてくる Claude Code は入れていないので、手元の claude を使う（pnpm-workspace.yaml）
        env: { CLAUDE_CODE_EXECUTABLE: "claude" },
      }),
    },
  },
  targets: [
    {
      engine: web(),
      app: {
        url: "http://localhost:5173",
        command: {
          executable: "vp",
          args: ["dev"],
          // 手元で vp dev を起動していれば、それを使う。CI では、いつも新しく起動する
          reuseExisting: true,
          // e2e は環境変数をほとんど渡さない。CI の仮の値は、ここに書いたものだけが vp dev に届く
          inheritEnv: ["AUTH_*"],
          log: ".e2e/logs/app.log",
        },
      },
    },
  ],
} satisfies E2EConfig;
