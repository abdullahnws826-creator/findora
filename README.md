# Findora

Your website, plus a private product manager that runs on your computer.

## 1. One-time setup
1. Unzip this folder somewhere safe, for example in Documents.
2. Install Node.js (free, "LTS" version) from https://nodejs.org
3. Windows: double-click **Start Manager (Windows).bat**.
   Mac: double-click **Start Manager (Mac).command**. If macOS blocks it, open System Settings > Privacy & Security and choose "Open Anyway".
4. The manager opens at http://localhost:4000. "Preview website" shows your site. Keep the black window open while you work.

Do not open the files in the `site` folder by double-clicking them; they will look unstyled. Use "Preview website".

## 2. Add a product
1. Choose **Add product**.
2. Fill in name, category and marketplace.
3. **Affiliate link:** create the link in your Daraz or AliExpress affiliate dashboard, copy it and paste it in. Use "Test this link". The site uses it exactly as pasted.
4. **Images:** choose one or more. The first is the main image. They are resized for you. Only use photos you are allowed to use (your own, or ones the affiliate program permits).
5. Price is optional. If left empty the site says "See price on marketplace".
6. Set Visibility to **Published** and choose **Save product**.
7. Put it online (section 5). Saving alone changes only your computer.

**Change a price:** click the product, edit the price and "Price checked on", save, upload again.
**Discount:** shown only if you enter the original price and tick that you checked it.
**Feature:** tick "Feature in Trending finds".
**Unpublish:** set Visibility to Unpublished. **Delete:** "Delete product".
**New marketplace:** just type its name in the Marketplace box.

## 3. Before you launch
- **Delete all demo products** (button under the product list). Their images are drawings and their prices are made up.
- Under **Settings**, replace the homepage picture with a real photo, and add a contact email if you want one.
- Read the Privacy and Terms pages. They are plain starting text, not legal advice. If you add analytics or ads, update the privacy page (edit `build.mjs`, search for "Privacy policy").
- Check your affiliate programs' rules on showing prices and using product images.

## 4. First deploy (Cloudflare Pages, free)
1. Create an account at https://dash.cloudflare.com
2. **Workers & Pages > Create application > Get started > Drag and drop your files**.
3. Name the project (for example `findora`), drag in the **site** folder (only that folder), then Deploy.
4. Copy your address (like `https://findora.pages.dev`).
5. In the manager: **Settings > Website address**, paste it, save. Then upload the `site` folder once more. This is needed for share previews and the sitemap.

Menus on hosting sites change from time to time; look for "upload" or "direct upload".

## 5. Publish changes later
Save in the manager, then in Cloudflare open your project > **Create a new deployment** > Production, and drag in the **site** folder again.
Drag-and-drop allows 1,000 files, roughly 200 products with one image each. Beyond that, ask a developer to set up automatic deploys.

## 6. Custom domain
1. Buy a domain (a yearly fee; the only cost here) from any registrar, such as Cloudflare for .com or a PKNIC reseller for .pk.
2. In your Pages project: **Custom domains > Set up a domain**, and follow the instructions. Using the domain without "www" requires pointing its nameservers to Cloudflare.
3. Change **Website address** in Settings to the new domain, save and upload again.

## 7. Instagram
Profile > Edit profile > Links > Add external link, then paste your address.
Link to one product with its page address, e.g. `https://yourdomain.com/product/your-product/` (good for story link stickers; links in captions are not clickable).
To collect all featured items in one link, use `https://yourdomain.com/trending/`.

## Safety and backups
- The manager only answers on your own computer. Never upload anything except the `site` folder.
- Back up the `data` and `public` folders regularly (copy them to Google Drive).
- If the product list is damaged, rename `data/products.json.backup` to `products.json` (it holds the previous save).
