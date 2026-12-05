#!/usr/bin/env python3
"""Build preparation for OraculoX 4.1.5; does not alter installed Discord."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import zipfile
import zlib

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "distribuicao/windows/OraculoX-Fonte-Plugins-4.1.4.zip"

def replace(root, file, before, after):
    path = root / file
    value = path.read_text(encoding="utf-8")
    if value.count(before) != 1:
        raise RuntimeError(f"Unexpected source: {file}, anchor {before[:80]!r}")
    path.write_text(value.replace(before, after), encoding="utf-8")

def prepare(out):
    from PIL import Image, ImageOps
    if out.exists() and any(out.iterdir()):
        raise RuntimeError(f"Output must be empty: {out}")
    out.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(SOURCE) as archive:
        for item in archive.infolist():
            target = (out / item.filename).resolve()
            if not target.is_relative_to(out.resolve()):
                raise RuntimeError(f"Unsafe archive member: {item.filename}")
        archive.extractall(out)
    portrait = out / "src/components/assets/oraculox-character.png"
    if zlib.crc32(portrait.read_bytes()) != 2803937424:
        raise RuntimeError("Unexpected OraculoX portrait")
    # Compatibility mode: compile plugin modules into the main renderer. The
    # enabled configuration, conflicts, platform restrictions and safe mode remain intact.
    replace(out, "scripts/build/build.mjs",
        'const CHUNKED_RENDERER = !watch && !IS_REPORTER && !process.env.ENDCORD_NO_PLUGIN_CHUNKS;',
        '// Compatibility build: keep plugin modules in the renderer, avoiding stale lazy chunks.\n'
        'const CHUNKED_RENDERER = !watch && !IS_REPORTER && process.env.ENDCORD_ENABLE_PLUGIN_CHUNKS === "1" && !process.env.ENDCORD_NO_PLUGIN_CHUNKS;')
    # Restore the former local-only voice simulation inside the packaged voice tab.
    # Never modify real voice state, media capture, or shared presence.
    voice_tab = "src/components/settings/tabs/voice/index.tsx"
    replace(out, voice_tab, 'import { getVoiceInstallation } from "./voiceBridge";',
        'import { getVoiceInstallation } from "./voiceBridge";\nimport LocalVoicePreview from "./localVoicePreview";')
    replace(out, voice_tab, '            <section className="ox-voice-card"><h2>Voicemeeter</h2>',
        '            <LocalVoicePreview key={userId ?? "signed-out"} />\n            <section className="ox-voice-card"><h2>Voicemeeter</h2>')
    (out / "src/components/settings/tabs/voice/localVoicePreview.tsx").write_text("""/* SPDX-License-Identifier: GPL-3.0-or-later */
import { useState } from "@webpack/common";

export default function LocalVoicePreview() {
    const [fakeMute, setFakeMute] = useState(false);
    const [fakeVoice, setFakeVoice] = useState(false);
    return <section className="ox-voice-card">
        <h2>Simulacao de voz local</h2>
        <p>Previa visual privada. Nao altera o microfone, a escuta ou o estado de voz no Discord.</p>
        <div className="ox-voice-inline">
            <button type="button" className="ox-voice-reset" aria-pressed={fakeMute}
                onClick={() => setFakeMute(value => !value)}>Fake Mute: {fakeMute ? "Ativo" : "Inativo"}</button>
            <button type="button" className="ox-voice-button" aria-pressed={fakeVoice}
                onClick={() => setFakeVoice(value => !value)}>Fake Voice: {fakeVoice ? "Ativo" : "Inativo"}</button>
        </div>
        <p role="status">Previa local: microfone {fakeMute || fakeVoice ? "silenciado" : "ativo"}; audio {fakeVoice ? "silenciado" : "ativo"}.</p>
        <button type="button" className="ox-voice-reset" onClick={() => { setFakeMute(false); setFakeVoice(false); }}>Limpar simulacao</button>
    </section>;
}
""", encoding="utf-8")
    # Use the existing character everywhere the shared installer branding is loaded.
    replace(out, "installer/UI/InstallerWindow.cs", """            var mark = new DrawingVisual();
            var pen = new Pen(Ink.Frozen(Color.FromRgb(0xFF, 0x54, 0x70)), 11);
            pen.StartLineCap = PenLineCap.Round;
            pen.EndLineCap = PenLineCap.Round;
            pen.Freeze();
            using (var dc = mark.RenderOpen())
            {
                dc.DrawLine(pen, new Point(24, 24), new Point(72, 72));
                dc.DrawLine(pen, new Point(72, 24), new Point(24, 72));
            }
            var bitmap = new RenderTargetBitmap(96, 96, 96, 96, PixelFormats.Pbgra32);
            bitmap.Render(mark);
            bitmap.Freeze();
            return bitmap;""", """            using (var stream = System.Reflection.Assembly.GetExecutingAssembly().GetManifestResourceStream("oraculox-character.png"))
            {
                if (stream == null) return null;
                var bitmap = new BitmapImage();
                bitmap.BeginInit();
                bitmap.CacheOption = BitmapCacheOption.OnLoad;
                bitmap.DecodePixelWidth = 512;
                bitmap.StreamSource = stream;
                bitmap.EndInit();
                bitmap.Freeze();
                return bitmap;
            }""")
    replace(out, "installer/UI/InstallerWindow.cs", "            _logo = LoadLogo();",
        "            _logo = LoadLogo();\n            if (_logo != null) Icon = _logo;")
    replace(out, "installer/UI/DesktopSetupWindow.cs", "            BitmapSource logo = InstallerWindow.LoadLogo();",
        "            BitmapSource logo = InstallerWindow.LoadLogo();\n            if (logo != null) Icon = logo;")
    replace(out, "installer/UI/DesktopSetupWindow.cs", 'Text = "Endcord", FontFamily = Ink.Display, FontSize = 17',
        'Text = "OraculoX", FontFamily = Ink.Display, FontSize = 17')
    replace(out, "scripts/buildOraculoXInstaller.ps1",
        "    ('/win32manifest:' + (Join-Path $root 'installer/app.manifest')),",
        "    ('/win32manifest:' + (Join-Path $root 'installer/app.manifest')),\n"
        "    ('/win32icon:' + (Join-Path $root 'assets/app_icon.ico')),\n"
        "    ('/resource:' + (Join-Path $root 'src/components/assets/oraculox-character.png') + ',oraculox-character.png'),")
    replace(out, "package.json", '"version": "4.1.4"', '"version": "4.1.6"')
    gui = out / "installer/InstallerGUI.cs"
    gui.write_text(gui.read_text(encoding="utf-8").replace("4.1.4.0", "4.1.6.0"), encoding="utf-8")
    # The app header already uses this portrait through EndcordMark/EndcordLogoIcon.
    icons = (out / "src/components/EndcordIcons.tsx").read_text(encoding="utf-8")
    assert "oraculox-character.png?base64" in icons and "EndcordLogoIcon = OraculoXMark" in icons
    # Square transparent PNG and multi-resolution Windows icon, no distortion.
    with Image.open(portrait) as im:
        fitted = ImageOps.contain(im.convert("RGBA"), (256, 256), Image.Resampling.LANCZOS)
        square = Image.new("RGBA", (256, 256))
        square.alpha_composite(fitted, ((256 - fitted.width)//2, (256 - fitted.height)//2))
        square.save(out / "assets/app_logo.png")
        square.save(out / "assets/app_icon.ico", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
        if (out / "browser").exists():
            square.save(out / "browser/icon.png")
    print("SOURCE_PREPARED", out)
    print("Portrait SHA256:", hashlib.sha256(portrait.read_bytes()).hexdigest())

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    prepare(parser.parse_args().out.resolve())
