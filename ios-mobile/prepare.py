#!/usr/bin/env python3
"""OraculoX Mobile overlay for a pinned Endcord Mobile source tree."""
import argparse
import hashlib
import json
import re
import zipfile
import zlib
from pathlib import Path

UPSTREAM = "ab2302f2ea504768f6a5dd499c0ced49d802f67a"
DESKTOP = "9d346daab3a51336de9d201ba96bac4f62388958"
REPO = "rafaelkuhldeoliveira-max/discord-utis-mod-"

def replace(root, name, before, after):
    p = root / name
    s = p.read_text(encoding="utf-8")
    if s.count(before) != 1:
        raise RuntimeError(f"Unexpected anchor in {name}: {before[:90]}")
    p.write_text(s.replace(before, after), encoding="utf-8")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mobile", type=Path, required=True)
    parser.add_argument("--desktop", type=Path, required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"\d+", args.run_id):
        raise ValueError("Invalid run ID")
    root = args.mobile
    base = f"https://raw.githubusercontent.com/{REPO}/oraculox-ios/distribuicao/ios/0.1.0-preview/{args.run_id}"
    plugins = root / "bundle/src/plugins"
    def plugin_hashes():
        return {p.relative_to(plugins).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                for p in sorted(plugins.rglob("*")) if p.is_file()}
    before = plugin_hashes()
    names = sorted(p.name for p in plugins.iterdir() if p.is_dir()
                   and any((p / n).is_file() for n in ("index.ts", "index.tsx")))
    if len(names) != 362:
        raise RuntimeError(f"Expected 362 mobile plugins, got {len(names)}")
    archive = args.desktop / "distribuicao/windows/OraculoX-Fonte-Plugins-4.1.4.zip"
    with zipfile.ZipFile(archive) as z:
        portrait = z.read("src/components/assets/oraculox-character.png")
    if zlib.crc32(portrait) != 2803937424:
        raise RuntimeError("Unexpected OraculoX portrait")
    (root / "bundle/src/assets/icons/endcord.png").write_bytes(portrait)
    replace(root, "bundle/src/core/i18n/default.json", '"BUNNY": "Endcord"', '"BUNNY": "Oráculo X"')
    replace(root, "bundle/src/lib/addons/themes/builtin/index.ts", "const PRESETS: Preset[] = [",
        'const PRESETS: Preset[] = [\n    { key: "oraculox", name: "Oráculo X", description: "Preto e vermelho escarlate.", accent: "#e83c57", light: "#ff8095", background: "#09090b" },')
    replace(root, "bundle/test/themes.test.ts", 'expect(ids.length).toBe(9);',
        'expect(ids.length).toBe(10);\n        expect(ids).toContain("endcord:theme/oraculox");')
    page = "bundle/src/core/ui/settings/pages/General/index.tsx"
    replace(root, page, "                <Updates />", '''                <TableRowGroup title="Oráculo X • iPhone">
                    <TableRow label="Versão mobile" subLabel="0.1.0 preview — base Endcord Mobile" />
                    <TableRow label="Plugins" subLabel="362 plugins nativos da base mobile; ativação individual." />
                    <TableRow label="Tema" subLabel="Selecione Oráculo X em Temas." />
                    <TableRow
                        arrow
                        label="Missões e Orbs"
                        subLabel="Consultar missões, progresso e recompensas no Discord."
                        onPress={() => void openSafeLink("https://discord.com/quests")}
                    />
                    <TableRow label="Compatibilidade" subLabel="O executor PowerShell de missões é exclusivo do Windows." />
                    <TableRow label="Licença Oráculo X" subLabel="Integração iOS ainda não validada." />
                </TableRowGroup>
                <Updates />''')
    # Dedicated native Orbs page, separate from the upstream plugin catalog.
    orbs_page = root / "bundle/src/core/ui/settings/pages/Orbs/index.tsx"
    orbs_page.parent.mkdir(parents=True, exist_ok=True)
    orbs_page.write_bytes((Path(__file__).resolve().parent / "Orbs.tsx").read_bytes())
    settings_page = "bundle/src/core/ui/settings/index.ts"
    replace(root, settings_page, '                key: "BUNNY_THEMES",', '''                key: "ORACULOX_ORBS",
                title: () => "Missões e Orbs",
                icon: findAssetId("CircleInformationIcon-primary"),
                render: () => import("@core/ui/settings/pages/Orbs")
            },
            {
                key: "BUNNY_THEMES",''')
    replace(root, page, 'onPress={() => void openSafeLink("https://discord.com/quests")}', '''onPress={() => navigation.push("BUNNY_CUSTOM_PAGE", {
                            title: "Missões e Orbs",
                            render: () => <Orbs />,
                        })}''')
    replace(root, page, 'import Updates from "@core/ui/settings/pages/General/Updates";',
        'import Updates from "@core/ui/settings/pages/General/Updates";\nimport Orbs from "@core/ui/settings/pages/Orbs";')
    # Keep every simulator assertion; replace only the fixture source with this build's actual signed bytecode.
    test_path = "ios/Tests/run.sh"
    test_download = next(line for line in (root / test_path).read_text(encoding="utf-8").splitlines()
                         if 'curl ' in line and '$SERVE/real.hbc' in line)
    replace(root, test_path, test_download, 'test -n "$ORACULOX_TEST_BUNDLE" && test -s "$ORACULOX_TEST_BUNDLE" && cp "$ORACULOX_TEST_BUNDLE" "$SERVE/real.hbc" || exit 1')
    constants = root / "bundle/src/lib/utils/constants.ts"
    old = next(s for s in constants.read_text(encoding="utf-8").splitlines() if s.startswith("export const BUILDS_URL = "))
    replace(root, "bundle/src/lib/utils/constants.ts", old, f'export const BUILDS_URL = "{base}";')
    replace(root, "ios/Sources/Tweak.xm",
        'https://raw.githubusercontent.com/Endcord/endcord-mobile/builds-next/endcord.min.js',
        base + "/endcord.min.js")
    replace(root, "ios/Sources/Settings.m", '@"Endcord v%@ Recovery Menu"', '@"Oraculo X v%@ Recovery Menu"')
    replace(root, "ios/control", "Name: Endcord\n", "Name: Oraculo X Mobile\n")
    replace(root, "ios/control", "Description: Endcord for Discord on iOS: plugins, themes and privacy",
        "Description: Oraculo X Mobile, based on Endcord Mobile for iOS")
    assert before == plugin_hashes(), "Original mobile plugins were unexpectedly modified"
    report = {"upstream_commit": UPSTREAM, "desktop_branding_commit": DESKTOP,
              "mobile_plugin_count": len(names), "plugin_files": len(before), "plugins": names,
              "bundle_url": base + "/endcord.min.js", "build_id": args.run_id,
              "version": "0.1.0-preview", "windows_untouched": True,
              "license_validation": "not integrated", "device_validation": "pending",
              "orbs": "native read-only quests panel and official links; no automatic completion"}
    args.report.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k != "plugins"}, ensure_ascii=False))

if __name__ == "__main__":
    main()
