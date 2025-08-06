require('dotenv').config();
const puppeteer = require('puppeteer');

(async () => {
    const startUrl = process.env.START_URL;

    console.log("Start URL:", startUrl || "Missing");
    if (!startUrl) {
        console.error("❌ Missing START_URL in .env file");
        process.exit(1);
    }

    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null
    });

    const page = (await browser.pages())[0];

    console.log("Opening course page...");
    await page.goto(startUrl, { waitUntil: 'networkidle2' });

    console.log("\n==============================");
    console.log("👉 Please log in manually in the opened Chrome window.");
    console.log("👉 Complete CAPTCHA if required.");
    console.log("👉 Navigate back to the course page after login.");
    console.log("👉 When ready, press ENTER here to start autoplay.");
    console.log("==============================\n");

    process.stdin.setRawMode(true);
    process.stdin.resume();
    await new Promise(resolve => process.stdin.once('data', resolve));

    console.log("Collecting video links...");
    const videoLinks = await page.$$eval('a[href*="lesson"]', links => {
        return [...new Set(links.map(a => a.href).filter(h => h.includes('lesson')))];
    });

    console.log(`Found ${videoLinks.length} videos.`);

    for (let link of videoLinks) {
        console.log(`▶ Playing: ${link}`);
        await page.goto(link, { waitUntil: 'networkidle2' });

        const hasVideo = await page.$('video');
        if (!hasVideo) {
            console.log("No video found here, skipping...");
            continue;
        }

        await page.evaluate(() => {
            const video = document.querySelector('video');
            if (video) {
                video.playbackRate = 16.0;
                video.play();
                setTimeout(() => {
                    video.currentTime = video.duration - 2;
                }, 2000);
            }
        });

        await new Promise(resolve => setTimeout(resolve, 4000)); // Wait to register as watched
    }

    console.log("✅ All videos watched!");
    await browser.close();
})();
