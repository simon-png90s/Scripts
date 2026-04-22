/**
 * @fileoverview 精简版 Cloudflare 测速脚本 (适用于 Quantumult X)
 * 原理：随机选取预设的 CF IP，通过请求 /cdn-cgi/trace 测算 HTTP 延迟
 */

// 预设的 Cloudflare 优质 IP/网段 (你可以根据需要自行增删)
const cfIPs = [
    "1.0.0.1", "1.1.1.1", "1.0.0.5", "1.1.1.5",
    "104.16.160.1", "104.17.160.1", "104.18.160.1", "104.19.160.1",
    "104.20.160.1", "104.21.160.1", "172.64.160.1", "172.65.160.1",
    "172.66.160.1", "172.67.160.1", "104.16.20.20", "104.16.50.50"
];

const TIMEOUT = 2000; // 请求超时时间 (毫秒)，越小标准越严
const TEST_COUNT = 8; // 每次随机测试的 IP 数量，建议不要超过 15 个，避免脚本超时

// 测速函数
function pingIP(ip) {
    const url = `http://${ip}/cdn-cgi/trace`;
    const start = Date.now();
    
    return new Promise((resolve) => {
        $task.fetch({ url: url, method: "GET", timeout: TIMEOUT }).then(
            (response) => {
                if (response.statusCode === 200) {
                    const latency = Date.now() - start;
                    resolve({ ip, latency, status: "ok" });
                } else {
                    resolve({ ip, latency: 9999, status: "error" });
                }
            },
            (reason) => {
                resolve({ ip, latency: 9999, status: "timeout" });
            }
        );
    });
}

// 主函数
async function runTest() {
    console.log("🚀 开始 Cloudflare IP 延迟测速...");
    
    // 随机打乱 IP 池并截取指定数量
    const testPool = cfIPs.sort(() => 0.5 - Math.random()).slice(0, TEST_COUNT);
    const results = [];

    // 并发发起测速请求
    const promises = testPool.map(ip => pingIP(ip));
    const rawResults = await Promise.all(promises);

    // 过滤出成功的记录
    for (const res of rawResults) {
        if (res.status === "ok") {
            results.push(res);
        }
    }

    // 按延迟从小到大排序
    results.sort((a, b) => a.latency - b.latency);

    if (results.length > 0) {
        const best = results[0];
        const logMsg = results.map(r => `🌐 ${r.ip} : ⏱ ${r.latency} ms`).join("\n");
        
        console.log(`✅ 测速完成，结果如下：\n${logMsg}`);
        
        // 发送通知
        $notify(
            "Cloudflare 优选 IP 测试完成", 
            `🏆 最优 IP: ${best.ip}`, 
            `⚡️ 延迟: ${best.latency}ms\n\n排行榜:\n${logMsg}`
        );
    } else {
        console.log("❌ 所有测试 IP 均超时或失败");
        $notify("Cloudflare 优选 IP 测试失败", "所有被测 IP 均超时或无响应", "请检查网络或增加超时时间。");
    }
    
    $done();
}

runTest();
