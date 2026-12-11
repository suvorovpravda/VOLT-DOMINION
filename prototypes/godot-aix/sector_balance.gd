extends PanelContainer
## The figures describe the simulated market sector, not the decorative spans.
signal inspect_grid
const MUTED:=Color("#adc2ce")
const LIVE:=Color("#96e0cd")
const WARN:=Color("#ffa78a")
var source:=Label.new()
var values:Array[Label]=[]
var tiles:=GridContainer.new()

func _ready()->void:
 set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
 offset_left=-350.0
 offset_right=350.0
 offset_bottom=-18.0
 offset_top=-121.0
 grow_vertical=Control.GROW_DIRECTION_BEGIN
 var skin:=StyleBoxFlat.new()
 skin.bg_color=Color("#121e2af5")
 skin.border_color=Color("#3a6671")
 skin.set_border_width_all(1)
 skin.set_corner_radius_all(11)
 skin.content_margin_left=14
 skin.content_margin_right=14
 skin.content_margin_top=8
 skin.content_margin_bottom=11
 add_theme_stylebox_override("panel",skin)
 var stack:=VBoxContainer.new()
 add_child(stack)
 var header:=HBoxContainer.new()
 stack.add_child(header)
 source.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 header.add_child(source)
 var grid:=Button.new()
 grid.text="Ouvrir l’interconnexion"
 grid.pressed.connect(func()->void:inspect_grid.emit())
 header.add_child(grid)
 var rule:=HSeparator.new()
 stack.add_child(rule)
 stack.add_child(tiles)
 tiles.columns=4
 tiles.add_theme_constant_override("h_separation",20)
 for title:String in ["Production secteur","Demande à couvrir","Échanges nets","Demande non servie"]:
  var cell:=VBoxContainer.new()
  cell.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  tiles.add_child(cell)
  var heading:=Label.new()
  heading.text=title
  heading.add_theme_color_override("font_color",MUTED)
  cell.add_child(heading)
  var value:=Label.new()
  value.text="—"
  value.add_theme_font_size_override("font_size",20)
  cell.add_child(value)
  values.append(value)

func amount(n:float)->String:
 if n>0.0 and n<0.001:return "< 0,001 MW"
 return ("%.3f MW"%n).replace(".",",")

func refresh(enabled:bool,online:bool,rejected:bool,balance:Dictionary,tick:int,copy:bool=false)->void:
 if not online or not balance.has("generationMW") or not balance.has("demandMW"):
  source.text="AIX · VISITE LIBRE" if not enabled else ("AIX · RESYNCHRONISATION" if rejected else ("AIX · BILAN INDISPONIBLE" if online else "AIX · SIMULATION NON CONNECTÉE"))
  if copy:source.text="COPIE DE CAMPAGNE · DONNÉES INDISPONIBLES"
  source.add_theme_color_override("font_color",MUTED)
  for value:Label in values:value.text="—"
  values[3].add_theme_color_override("font_color",MUTED)
  return
 source.text=("COPIE DE CAMPAGNE · LECTURE SEULE · PAS %d" if copy else "AIX · SCÉNARIO D’ESSAI · PAS %d")%tick
 source.add_theme_color_override("font_color",WARN if copy else LIVE)
 values[0].text=amount(balance.generationMW)
 values[1].text=amount(balance.demandMW)
 var net:float=balance.exportMW-balance.importMW
 if absf(net)<0.000000001:values[2].text="Solde nul"
 elif net>0.0:values[2].text="Export "+amount(net)
 else:values[2].text="Import "+amount(-net)
 values[3].text=amount(balance.shortageMW)
 values[3].add_theme_color_override("font_color",WARN if balance.shortageMW>0.000001 else LIVE)
