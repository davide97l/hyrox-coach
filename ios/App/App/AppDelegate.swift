import UIKit
import Capacitor
import WebKit
import AVFoundation

/// Capacitor plugin that keeps the app alive in background by:
/// 1. Configuring AVAudioSession for .playback (required for background audio)
/// 2. Playing inaudible audio via native AVAudioPlayer (not WebView)
/// 3. This keeps the JS thread running so TTS calls continue to fire
@objc(BackgroundAudioPlugin)
class BackgroundAudioPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "BackgroundAudioPlugin"
    let jsName = "BackgroundAudio"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "enable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disable", returnType: CAPPluginReturnPromise),
    ]

    private var audioPlayer: AVAudioPlayer?
    private var isEnabled = false

    @objc func enable(_ call: CAPPluginCall) {
        guard !isEnabled else {
            call.resolve()
            return
        }

        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .spokenAudio, options: [.mixWithOthers, .duckOthers])
            try session.setActive(true, options: [])
        } catch {
            print("BackgroundAudioPlugin: failed to configure audio session: \(error)")
            call.reject("Failed to configure audio session", nil, error)
            return
        }

        // Generate a tiny silent WAV in memory (44-byte header + 22050 silence samples = ~0.5s looped)
        let sampleRate: Int = 22050
        let numSamples: Int = sampleRate / 2  // 0.5 seconds
        let bitsPerSample: Int = 16
        let numChannels: Int = 1
        let byteRate = sampleRate * numChannels * bitsPerSample / 8
        let blockAlign = numChannels * bitsPerSample / 8
        let dataSize = numSamples * blockAlign
        let chunkSize = 36 + dataSize

        var wav = Data()
        wav.append(contentsOf: [0x52, 0x49, 0x46, 0x46]) // "RIFF"
        wav.append(contentsOf: withUnsafeBytes(of: UInt32(chunkSize).littleEndian) { Array($0) })
        wav.append(contentsOf: [0x57, 0x41, 0x56, 0x45]) // "WAVE"
        wav.append(contentsOf: [0x66, 0x6D, 0x74, 0x20]) // "fmt "
        wav.append(contentsOf: withUnsafeBytes(of: UInt32(16).littleEndian) { Array($0) }) // subchunk size
        wav.append(contentsOf: withUnsafeBytes(of: UInt16(1).littleEndian) { Array($0) })  // PCM
        wav.append(contentsOf: withUnsafeBytes(of: UInt16(numChannels).littleEndian) { Array($0) })
        wav.append(contentsOf: withUnsafeBytes(of: UInt32(sampleRate).littleEndian) { Array($0) })
        wav.append(contentsOf: withUnsafeBytes(of: UInt32(byteRate).littleEndian) { Array($0) })
        wav.append(contentsOf: withUnsafeBytes(of: UInt16(blockAlign).littleEndian) { Array($0) })
        wav.append(contentsOf: withUnsafeBytes(of: UInt16(bitsPerSample).littleEndian) { Array($0) })
        wav.append(contentsOf: [0x64, 0x61, 0x74, 0x61]) // "data"
        wav.append(contentsOf: withUnsafeBytes(of: UInt32(dataSize).littleEndian) { Array($0) })
        wav.append(Data(count: dataSize)) // silence

        do {
            audioPlayer = try AVAudioPlayer(data: wav)
            audioPlayer?.numberOfLoops = -1  // infinite loop
            audioPlayer?.volume = 0.001       // near-silent
            audioPlayer?.prepareToPlay()
            audioPlayer?.play()
            isEnabled = true
            call.resolve()
        } catch {
            print("BackgroundAudioPlugin: failed to start audio player: \(error)")
            call.reject("Failed to start audio player", nil, error)
        }
    }

    @objc func disable(_ call: CAPPluginCall) {
        audioPlayer?.stop()
        audioPlayer = nil
        isEnabled = false

        do {
            try AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
        } catch {
            print("BackgroundAudioPlugin: failed to deactivate audio session: \(error)")
        }

        call.resolve()
    }
}

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    private func findWebView(in view: UIView) -> WKWebView? {
        if let web = view as? WKWebView {
            return web
        }
        for sub in view.subviews {
            if let found = findWebView(in: sub) {
                return found
            }
        }
        return nil
    }

    private func activeWindows() -> [UIWindow] {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
    }

    private func styleStartupSurfaces(window: UIWindow?) {
        window?.backgroundColor = .black

        guard let rootView = window?.rootViewController?.view else {
            return
        }

        rootView.backgroundColor = .black

        if let web = findWebView(in: rootView) {
            web.scrollView.contentInsetAdjustmentBehavior = .never
            web.isOpaque = false
            web.backgroundColor = .clear
            web.scrollView.backgroundColor = .clear
        }
    }

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Register custom Capacitor plugins
        let bridge = (window?.rootViewController as? CAPBridgeViewController)?.bridge
        bridge?.registerPluginInstance(BackgroundAudioPlugin())

        // Override point for customization after application launch.

        // Ensure WKWebView scroll view doesn't automatically adjust content inset
        // This prevents double-padding when using CSS safe-area insets (viewport-fit=cover)
        styleStartupSurfaces(window: window ?? activeWindows().first)

        DispatchQueue.main.async {
            if let firstWindow = self.window ?? self.activeWindows().first {
                self.styleStartupSurfaces(window: firstWindow)
            } else {
                for win in self.activeWindows() {
                    self.styleStartupSurfaces(window: win)
                }
            }
        }

        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}
