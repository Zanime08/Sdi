#!/usr/bin/env python3
"""
Comprehensive automated verification suite for:
1. WPF XAML well-formedness, ResourceDictionary keys, DynamicResource/StaticResource references,
   x:Class <-> C# partial class alignment, event handler methods in code-behind, and PNG assets.
2. Web SaaS (docs/) HTML/CSS/JS syntax and Node headless test of the PKZIP C# WPF generator
   (verifying valid PKZIP headers, CRC32 entries, UTF-8 filenames, valid XML inside generated XAML).
"""

import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def check_wpf_xaml_and_codebehind():
    print("[1/3] Checking WPF XAML files, palette keys, and C# code-behind...")
    csproj = ROOT / "Sdi.csproj"
    ET.parse(csproj)

    palette_tree = ET.parse(ROOT / "Palette.xaml")
    palette_raw = (ROOT / "Palette.xaml").read_text(encoding="utf-8")
    defined_brushes = set(re.findall(r'x:Key="([^"]+)"', palette_raw))

    res_raw = (ROOT / "MainWindowResources.xaml").read_text(encoding="utf-8")
    defined_styles = set(re.findall(r'x:Key="([^"]+)"', res_raw))

    xaml_files = [
        "App.xaml",
        "Palette.xaml",
        "MainWindowResources.xaml",
        "MainWindow.xaml",
        "CharactersListPage.xaml",
        "ShopPage.xaml",
        "CharacterEditorPage.xaml",
        "SettingsPage.xaml",
    ]

    for xf in xaml_files:
        fpath = ROOT / xf
        assert fpath.exists(), f"Missing XAML file: {xf}"
        ET.parse(fpath)  # Raises ParseError if invalid XML
        raw = fpath.read_text(encoding="utf-8")

        # Check DynamicResource references exist in Palette.xaml
        for dyn in re.findall(r"\{DynamicResource\s+([^\}]+)\}", raw):
            key = dyn.strip()
            assert key in defined_brushes, f"{xf} references unknown DynamicResource '{key}'"

        # Check x:Class and Click/Changed handlers in .xaml.cs
        m_cls = re.search(r'x:Class="Sdi\.([A-Za-z0-9_]+)"', raw)
        if m_cls and (ROOT / f"{xf}.cs").exists():
            cls_name = m_cls.group(1)
            cs_raw = (ROOT / f"{xf}.cs").read_text(encoding="utf-8")
            assert f"partial class {cls_name}" in cs_raw, f"{xf}.cs missing partial class {cls_name}"

            # Check event handlers (with word boundary so IsChecked="True" is not matched)
            for attr in ("Click", "SelectionChanged", "TextChanged", "ValueChanged", "Checked", "Unchecked"):
                for handler in re.findall(rf'(?<![A-Za-z]){attr}="([A-Za-z0-9_]+)"', raw):
                    assert f"void {handler}(" in cs_raw, f"Handler '{handler}' from {xf} missing in {xf}.cs"

    # Check PNG assets referenced in Sdi.csproj
    csproj_raw = csproj.read_text(encoding="utf-8")
    for res_path in re.findall(r'Resource Include="([^"]+)"', csproj_raw):
        norm = ROOT / res_path.replace("\\", "/")
        assert norm.exists() and norm.stat().st_size > 200, f"Missing or empty PNG resource: {norm}"

    print("  ✓ All 8 XAML files, resource dictionaries, event handlers, and PNG assets verified!")


def check_js_and_zip_generator():
    print("[2/3] Testing Web Studio Forge JS & PKZIP C# project generator in Node...")
    node_test = r"""
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

// Mock browser globals for headless generator test
const sandbox = {
  window: {},
  TextEncoder,
  Uint8Array,
  Uint32Array,
  DataView,
  Blob,
  Date,
  Math,
  Number,
  String,
  Object,
  Promise,
  console,
  document: {
    createElement: () => ({
      width: 240,
      height: 240,
      getContext: () => ({
        fillStyle: '', strokeStyle: '', lineWidth: 1,
        beginPath(){}, roundRect(){}, fill(){}, stroke(){},
        arc(){}, moveTo(){}, lineTo(){}, closePath(){}
      }),
      toBlob: (cb) => cb(new Blob([new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0])]))
    })
  }
};

vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('docs/presets.js', 'utf8'), sandbox);
vm.runInContext(fs.readFileSync('docs/zip-generator.js', 'utf8'), sandbox);

(async () => {
  const presets = Object.keys(sandbox.window.SDI_PRESETS);
  assert(presets.length >= 5, 'Expected at least 5 presets');

  for (const key of presets) {
    const preset = sandbox.window.SDI_PRESETS[key];
    const theme = sandbox.window.SDI_THEMES.obsidian;
    const cfg = {
      projectName: 'TestSdi_' + key,
      studentName: 'Тестов П.П.',
      groupName: 'ИСиП-42',
      universityName: 'Тестовый ВУЗ',
      preset,
      theme,
      targetFramework: 'net10.0-windows',
      items: preset.items
    };

    const blob = await sandbox.window.SdiGeneratorEngine.generateWpfProjectZip(cfg);
    const buf = Buffer.from(await blob.arrayBuffer());
    // Check PKZIP magic bytes PK\x03\x04
    assert.strictEqual(buf[0], 0x50);
    assert.strictEqual(buf[1], 0x4b);
    assert.strictEqual(buf[2], 0x03);
    assert.strictEqual(buf[3], 0x04);
    assert(buf.length > 15000, 'Generated ZIP should contain full C# WPF project + report');

    // Check End of Central Directory PK\x05\x06 at the end
    assert.strictEqual(buf[buf.length - 22], 0x50);
    assert.strictEqual(buf[buf.length - 21], 0x4b);
    assert.strictEqual(buf[buf.length - 20], 0x05);
    assert.strictEqual(buf[buf.length - 19], 0x06);

    const html = sandbox.window.SdiGeneratorEngine.buildGostReportHtml(cfg);
    assert(html.includes('ОТЧЁТ ПО ПРАКТИЧЕСКОЙ РАБОТЕ'));
    assert(html.includes(preset.title));
  }
  const preset = sandbox.window.SDI_PRESETS.rpg;
  const base = {
    projectName: 'SafeProject', studentName: '<img src=x onerror=alert(1)>', groupName: 'Group',
    universityName: 'University', preset, theme: sandbox.window.SDI_THEMES.obsidian,
    targetFramework: 'net10.0-windows', items: preset.items
  };
  const report = sandbox.window.SdiGeneratorEngine.buildGostReportHtml(base);
  assert(!report.includes('<img src=x'), 'User fields must be escaped in generated HTML');
  assert(report.includes('&lt;img src=x'), 'Escaped text should remain visible');
  assert.throws(() => sandbox.window.SdiGeneratorEngine.buildGostReportHtml({ ...base, projectName: '../unsafe' }), /Имя проекта/);
  assert.throws(() => sandbox.window.SdiGeneratorEngine.buildGostReportHtml({ ...base, targetFramework: 'net999.0-windows' }), /поддерживаемую версию/);
  assert.throws(() => sandbox.window.SdiGeneratorEngine.buildGostReportHtml({ ...base, items: new Array(101).fill(preset.items[0]) }), /100 карточек/);
  console.log('  ✓ All 5 presets produced valid ZIPs; HTML escaping and export validation verified!');
})().catch(err => { console.error(err); process.exit(1); });
"""
    res = subprocess.run(["node", "-e", node_test], cwd=ROOT, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr, file=sys.stderr)
        sys.exit(1)
    print(res.stdout.strip())

    # Also syntax-check app.js
    chk = subprocess.run(["node", "--check", "docs/app.js"], cwd=ROOT, capture_output=True, text=True)
    assert chk.returncode == 0, f"Syntax error in docs/app.js: {chk.stderr}"


def check_unzip_with_python_zipfile():
    print("[3/3] Verifying generated ZIP opens cleanly in standard Python zipfile + XML parser...")
    node_dump = r"""
const fs = require('fs');
const vm = require('vm');
const sandbox = {
  window: {}, TextEncoder, Uint8Array, Uint32Array, DataView, Blob, Date, Math, Number, String, Object, Promise, console,
  document: {
    createElement: () => ({
      width: 240, height: 240,
      getContext: () => ({ beginPath(){}, roundRect(){}, fill(){}, stroke(){}, arc(){}, moveTo(){}, lineTo(){}, closePath(){} }),
      toBlob: (cb) => cb(new Blob([new Uint8Array([137,80,78,71,13,10,26,10])]))
    })
  }
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('docs/presets.js', 'utf8'), sandbox);
vm.runInContext(fs.readFileSync('docs/zip-generator.js', 'utf8'), sandbox);
(async () => {
  const p = sandbox.window.SDI_PRESETS.rpg;
  const blob = await sandbox.window.SdiGeneratorEngine.generateWpfProjectZip({
    projectName: 'SdiRpgDemo', studentName: 'Учащийся', groupName: 'Учебная группа',
    preset: p, theme: sandbox.window.SDI_THEMES.obsidian, targetFramework: 'net10.0-windows',
    items: p.items.map((item, index) => index === 0 ? { ...item, desc: 'line one' + String.fromCharCode(10) + 'Injected code' } : item)
  });
  fs.writeFileSync('build/test_sdi_export.zip', Buffer.from(await blob.arrayBuffer()));
})();
"""
    (ROOT / "build").mkdir(exist_ok=True)
    subprocess.run(["node", "-e", node_dump], cwd=ROOT, check=True)
    import zipfile
    with zipfile.ZipFile(ROOT / "build" / "test_sdi_export.zip", "r") as zf:
        bad = zf.testzip()
        assert bad is None, f"CRC mismatch in generated zip on entry {bad}"
        names = zf.namelist()
        assert "SdiRpgDemo/SdiRpgDemo.csproj" in names
        assert "SdiRpgDemo/MainWindow.xaml" in names
        source = zf.read("SdiRpgDemo/DataStore.cs").decode("utf-8-sig")
        assert 'Description = "line one Injected code"' in source, "Control characters should be normalized before code generation"
        for name in names:
            if name.endswith((".xaml", ".csproj", ".slnx")):
                raw_bytes = zf.read(name)
                text = raw_bytes.decode("utf-8-sig")
                ET.fromstring(text)
    print("  ✓ Standard zipfile CRC check & XML validation of all generated XAML/.csproj files passed!")


if __name__ == "__main__":
    check_wpf_xaml_and_codebehind()
    check_js_and_zip_generator()
    check_unzip_with_python_zipfile()
    print("\nALL CHECKS PASSED SUCCESSFULLY!")
