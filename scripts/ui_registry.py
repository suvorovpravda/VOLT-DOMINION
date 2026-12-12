"""Compile the static Volt Dominion navigation registry before touching build outputs."""
import json
import re

TOKEN = re.compile(r"[a-z][a-z0-9-]*\Z")
RID = re.compile(r"[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*\Z")
THEMES = {"home", "bank", "admin", "scada", "mining", "markets", "atlas", "agenda", "system"}


def compile_registry(root):
    def read(kind):
        for file in sorted((root / "ui" / kind).glob("*.json")):
            value = json.loads(file.read_text(encoding="utf-8"))
            if value.get("schemaVersion") != 1 or not isinstance(value.get("order"), int):
                raise ValueError(f"{file}: invalid schema or order")
            yield value

    apps, modules = list(read("apps")), list(read("modules"))
    # The mirror must bind to existing projections and parts; the fixtures may
    # also exercise the descriptor validator in an isolated source-free tree.
    client_source = root / "web" / "client.js"
    desk_source = root / "web" / "atlas" / "pc-desk.js"
    views, parts, directories = None, {}, set()
    if client_source.is_file() and desk_source.is_file():
        source = client_source.read_text(encoding="utf-8")
        views = set(re.findall(r'([a-z]+):"', re.search(r"^const views=\{(.+)\};$",source,re.M)[1]))
        desk = desk_source.read_text(encoding="utf-8")
        parts = {name: set(re.findall(r'\["([a-z0-9-]+)","', row)) for name,row in re.findall(r'^ ([a-z]+):\[(.*)\],?$', desk.split("const pcParts={",1)[1].split("};",1)[0],re.M)}
        directories = set(re.findall(r'^ \["([a-z0-9-]+)","',desk.split("const pcGroups=[",1)[1].split("];",1)[0],re.M))
        parts.setdefault("mining",set()).add("room")
    seen = {k: set() for k in ("id", "route", "alias", "shortcut")}
    def unique(kind, item):
        if item in seen[kind]:
            raise ValueError(f"UI registry: duplicate {kind}: {item}")
        seen[kind].add(item)

    app_ids = set()
    for app in apps:
        key = app["id"]
        if not TOKEN.fullmatch(key) or app["theme"] not in THEMES or app["dock"] not in ("available", "pinned-default"):
            raise ValueError(f"UI registry: invalid app: {key}")
        if not TOKEN.fullmatch(app["icon"]) or not re.fullmatch(r"#[a-fA-F0-9]{6}", app["color"]):
            raise ValueError(f"UI registry: invalid icon or color: {key}")
        unique("id", key)
        app_ids.add(key)

    for item in modules:
        key = item["id"]
        route, nav, legacy = item["route"], item["nav"], item["legacy"]
        entity = route.get("entity")
        if not RID.fullmatch(key) or item["appId"] not in app_ids or not key.startswith(item["appId"]+"."):
            raise ValueError(f"UI registry: invalid module: {key}")
        unique("id", key)
        if not re.fullmatch(r"/app/[a-z0-9.-]+(?:/:id)?", route["path"]):
            raise ValueError(f"UI registry: invalid path: {route['path']}")
        if bool(entity) != route["path"].endswith("/:id") or entity and entity != {"param": "id", "kind": "lot", "codec": "positive-safe-id"}:
            raise ValueError(f"UI registry: invalid entity route: {key}")
        unique("route", route["path"])
        unique("alias", "#" + route["path"])
        for alias in route["aliases"]:
            if not re.fullmatch(r"#[a-z0-9-]+(?:/[a-z0-9-]+)*(?:/:id)?", alias) or bool(entity) != alias.endswith("/:id"):
                raise ValueError(f"UI registry: invalid alias: {alias}")
            unique("alias", alias)
        if nav["placement"] not in ("tab", "detail", "hidden") or not TOKEN.fullmatch(legacy["view"]):
            raise ValueError(f"UI registry: invalid navigation: {key}")
        if views is not None:
            if legacy["view"] not in views or (legacy.get("part") and legacy["part"] not in parts.get(legacy["view"],set())) or (legacy.get("directory") and legacy["directory"] not in directories):
                raise ValueError(f"UI registry: unknown legacy destination: {key}")
        if nav.get("shortcut"):
            chord = nav["shortcut"].strip().upper()
            if chord in {"F1", "F11"} or not re.fullmatch(r"(?:F(?:[1-9]|1[0-2])|ALT\+SHIFT\+[A-Z])", chord):
                raise ValueError(f"UI registry: invalid shortcut: {chord}")
            unique("shortcut", chord)

    by_id = {m["id"]: m for m in modules}
    if not apps or not modules:
        raise ValueError("UI registry: empty manifests")
    for app in apps:
        default = by_id.get(app["defaultRoute"])
        if not default or default["appId"] != app["id"] or default["nav"]["placement"] != "tab":
            raise ValueError(f"UI registry: invalid default: {app['id']}")
    if views is not None:
        historical={"#poste-"+v for v in views}
        historical |= {"#poste-"+v+"/"+p for v,opts in parts.items() for p in opts if p!="room"}
        historical |= {"#service-"+d for d in directories} | {"#poste-mining/room/:id"}
        if not historical.issubset(seen["alias"]):
            raise ValueError("UI registry: missing historical routes "+str(sorted(historical-seen["alias"])))
    order = lambda x: (x["order"], x["id"])
    return {"apps": sorted(apps,key=order), "modules": sorted(modules,key=order)}
