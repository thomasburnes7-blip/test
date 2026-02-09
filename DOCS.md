# Oasis Link - Developer Documentation

## 1. How to Reskin the Game

Oasis Link is designed to be easily reskinned by modifying the configuration files and assets.

### Colors and Theme
The game uses Tailwind CSS for styling. You can customize the color palette in the `index.html` file within the `tailwind.config` script block.

Key colors to modify:
- **primary**: The color of the water source and active paths (Default: `#8CAAF3` - Blue).
- **background-light**: The main background color (Default: `#FEF9E7` - Cream).
- **text-main**: Primary text color (Default: `#5A4633` - Brown).
- **achievement-bg**: Background for the new flower unlock screen.

### Images and Icons
Game assets are defined in `utils/gameUtils.ts`.

- **Leaf Background**: Change `LEAF_IMAGE_URL`.
- **Rock Obstacle**: Change `ROCK_IMAGE_URL`.
- **Flowers**: The `FLOWER_IMAGES` array contains the URLs for the flower collectibles. You can replace these with your own SVGs or PNGs.
- **CDN**: The game currently uses Twemoji from cdnjs. You can host assets locally or point to a different CDN by changing `CDN_BASE`.

### Fonts
Fonts are loaded via Google Fonts in `index.html`. 
1. Replace the `<link>` tag in `index.html` with your desired font.
2. Update the `fontFamily` section in the `tailwind.config` in `index.html`.

## 2. AdMob Integration Guide

Since Oasis Link is a web-based React application, standard mobile AdMob SDKs (for iOS/Android native) do not work directly in the browser. However, you have two main options depending on your deployment strategy.

### Option A: Web Deployment (HTML5 Game)
If you are hosting this game on a website, use **Google AdSense** or **AdMob for HTML5 Games**.

1.  **Sign Up**: Create an account on Google AdSense.
2.  **Add Script**: Copy the AdSense script tag provided by Google and paste it into the `<head>` section of `index.html`.
    ```html
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-YOUR_ID" crossorigin="anonymous"></script>
    ```
3.  **Place Ad Units**:
    *   Create a component (e.g., `AdBanner.tsx`) that renders the `<ins>` tag from AdSense.
    *   Place this component in `OasisGame.tsx`. Good locations are:
        *   At the bottom of the **Start Screen**.
        *   In the **Achievement/Level Complete** screen (Interstitial style).
        *   Fixed at the bottom of the **Game Screen** (Banner style).

### Option B: Mobile App (Capacitor / Cordova)
If you are packaging this React app as a mobile app using Capacitor or Cordova, you can use native AdMob plugins.

**Using Capacitor:**
1.  **Install Plugin**:
    ```bash
    npm install @capacitor-community/admob
    npx cap update
    ```
2.  **Initialize**:
    In `App.tsx` or `index.tsx`:
    ```typescript
    import { AdMob } from '@capacitor-community/admob';

    export const App = () => {
      useEffect(() => {
         AdMob.initialize({ requestTrackingAuthorization: true });
      }, []);
      // ...
    }
    ```
3.  **Show Ads**:
    Modify `components/OasisGame.tsx` to trigger ads during game flow events.

    *   **Banner Ad**: Call `AdMob.showBanner(options)` when the game mounts.
    *   **Interstitial Ad**: Call `AdMob.prepareInterstitial(options)` and then `AdMob.showInterstitial()` inside the `handleNextLevel` function.

    **Example Code for `handleNextLevel`:**
    ```typescript
    const handleNextLevel = async () => {
       // Show Ad before advancing
       await AdMob.showInterstitial();
       
       // ... existing level advancement logic ...
    };
    ```

## 3. Game Difficulty Configuration
You can adjust the level generation logic in `utils/gameUtils.ts` under the `getDifficulty` function.
- **gridSize**: Size of the board (e.g., 5x5 to 8x8).
- **numFlowers**: Number of paths to generate.
- **rockDensity**: Percentage of empty space filled with rocks.
- **maxTurns**: Maximum number of turns allowed in a path.
- **numSnails**: Number of moving obstacles.
