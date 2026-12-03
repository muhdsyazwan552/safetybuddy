<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>{{ $docTitle }} {{ $refNo }}</title>
<style>
    @page { margin: 10mm 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Helvetica, sans-serif; font-size: 9px; color: #000; line-height: 1.35; }
    table { width: 100%; border-collapse: collapse; }
    tr { page-break-inside: avoid; }
    img { display: block; width: 100%; height: auto; }
    p { margin: 0; }

    .cover { text-align: center; }
    .cover .doc-ref { text-align: right; font-weight: bold; font-size: 10px; margin-bottom: 4px; }
    .boxed { border: 1.5px solid #000; font-weight: bold; }
    .cover .co-name { padding: 5px; font-size: 18px; }
    .cover .logo { width: auto; height: auto; max-width: 90mm; max-height: 55mm; margin: 22px auto 0; }
    .cover .doc-title { margin: 26px 0 12px; font-size: 17px; }
    .cover .month { width: 55%; margin: 0 auto; padding: 4px; font-size: 16px; }
    .cover .doc-sub { margin-top: 8px; font-size: 10px; }
    .sign-box { table-layout: fixed; margin-top: 60px; text-align: left; }
    .sign-box th { border: 1.5px solid #000; padding: 3px; font-size: 9px; text-align: center; }
    .sign-box td { padding: 5px 2px 0; vertical-align: top; line-height: 1.9; }
    .sign-box .gap { width: 6%; padding: 0; }
    .contents { margin-top: 55px; text-align: left; border-top: 3px solid #000; padding-top: 14px; }
    .contents p { margin: 0 0 6px 14px; font-size: 11px; }
    .contents .contents-title { margin: 0 0 10px; font-weight: bold; text-decoration: underline; }

    .section { page-break-before: always; border-bottom: 3px solid #000; padding-bottom: 8px; }
    .sec-title { margin: 0 0 10px; font-size: 11px; text-decoration: underline; }
    .intro { margin: 0 0 8px; }

    table.grid { table-layout: fixed; border: 1.5px solid #000; }
    table.grid th, table.grid td { border-left: 1px solid #000; border-right: 1px solid #000; padding: 2px 3px; text-align: center; vertical-align: middle; overflow-wrap: break-word; }
    table.grid th { border-top: 1px solid #000; border-bottom: 1px solid #000; font-weight: bold; text-transform: none; }
    table.grid td { border-top: 1px dotted #555; border-bottom: 1px dotted #555; }
    table.grid td:first-child { font-weight: bold; }
    table.grid.narrow th { font-size: 7px; padding: 2px 1px; }
    table.grid tr.total td { border-top: 1px solid #000; border-bottom: 1px solid #000; font-weight: bold; }
    table.grid.boxed-rows td { border-style: solid; text-align: left; font-weight: normal; font-size: 8px; }
    table.grid tr.setting th { padding: 4px 3px; }

    .split td.cell, table.split > tbody > tr > td, table.split > tr > td { vertical-align: top; padding: 0; }
    .pair { margin-top: 10px; page-break-inside: avoid; }
    .pair .grid th, .pair .grid td { font-size: 8px; padding: 1px 2px; }
    .chart { margin-top: 9px; page-break-inside: avoid; }
    .end-note { margin-top: 24px; text-align: center; }
</style>
</head>
<body>
@yield('body')
</body>
</html>
