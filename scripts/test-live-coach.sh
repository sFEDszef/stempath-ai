#!/usr/bin/env bash
# Local operator only: never store the key on disk or pass it as an argument.
set +x
set -eu
cd "$(dirname "$0")/.."
# Probe the actual route without credentials or a model. Never retry paid requests.
env -u DEEPSEEK_API_KEY node --input-type=module <<'NODE'
const base = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '');
if (!['https://api.deepseek.com', 'https://api.deepseek.com/v1'].includes(base)) {
  console.error('请检查 DEEPSEEK_BASE_URL，必须使用 DeepSeek 官方地址。');
  process.exit(1);
}
const codes = new Set(['ECONNRESET','ECONNREFUSED','ETIMEDOUT','ENOTFOUND','EAI_AGAIN',
  'UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET','CERT_HAS_EXPIRED','ERR_TLS_CERT_ALTNAME_INVALID']);
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}',
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    await response.body?.cancel();
    if (response.status !== 401) {
      console.error(`匿名检查返回 HTTP ${response.status}，未验证密钥，已停止。`);
      process.exit(1);
    }
    console.log('DeepSeek 聊天接口可达。接下来才验证密钥并测试虚构学生。');
    break;
  } catch (error) {
    const code = error.cause?.code;
    const reason = error.name === 'TimeoutError' ? 'Timeout' : codes.has(code) ? code : 'NETWORK_ERROR';
    console.error(`匿名网络检查 ${attempt}/3：${reason}`);
    if (attempt === 3) {
      console.error('未发送密钥或模型请求。请换网络后重试。');
      process.exit(1);
    }
    await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
  }
}
NODE
if [[ -z "${DEEPSEEK_API_KEY:-}" ]]; then
  read -r -s -p 'DeepSeek API key (hidden): ' DEEPSEEK_API_KEY
  printf '\n'
fi
if [[ -z "$DEEPSEEK_API_KEY" ]]; then
  echo '未输入密钥，已停止。' >&2
  exit 1
fi
export DEEPSEEK_API_KEY STEMPATH_LIVE_TEST=yes
exec ./node_modules/.bin/vitest run tests/live-coach.test.ts --reporter=verbose
