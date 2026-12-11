extends CanvasLayer
## Client de suivi : pas de réseau ni d’application de patch dans la scène jouable.
const MAX_LOG:=24000
var launcher:=""
var logdir:=""
var token:=""
var elapsed:=0.0
var last_phase:=""
var scanning:=false
var box:=PanelContainer.new()
var headline:=Label.new()
var detail:=Label.new()
var trail:=RichTextLabel.new()
var bar:=ProgressBar.new()
var trigger:=Button.new()
var activity:=Label.new()

func _ready()->void:
 layer=30
 launcher=OS.get_environment("VOLT_NATIVE_LAUNCHER")
 logdir=OS.get_environment("VOLT_NATIVE_UPDATE_DIR")
 var shell:=Control.new()
 shell.mouse_filter=Control.MOUSE_FILTER_IGNORE
 add_child(shell)
 shell.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 trigger.text="Mises à jour"
 trigger.tooltip_text="Voir l’état de la mise à jour de Volt Dominion"
 shell.add_child(trigger)
 trigger.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
 trigger.offset_left=-162
 trigger.offset_right=-22
 trigger.offset_top=22
 trigger.offset_bottom=57
 trigger.pressed.connect(func()->void:box.visible=not box.visible)
 shell.add_child(box)
 box.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
 box.offset_left=-232
 box.offset_right=232
 box.offset_top=-156
 box.offset_bottom=156
 var style:=StyleBoxFlat.new()
 style.bg_color=Color("#121d27")
 style.border_color=Color("#4d7c88")
 style.set_border_width_all(1)
 style.set_corner_radius_all(14)
 style.content_margin_left=20
 style.content_margin_right=20
 style.content_margin_top=15
 style.content_margin_bottom=17
 box.add_theme_stylebox_override("panel",style)
 var stack:=VBoxContainer.new()
 stack.add_theme_constant_override("separation",10)
 box.add_child(stack)
 var title:=Label.new()
 title.text="VOLT DOMINION  /  MISES À JOUR"
 title.add_theme_color_override("font_color",Color("#92d7cd"))
 var top:=HBoxContainer.new()
 stack.add_child(top)
 title.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 top.add_child(title)
 activity.text="●  PRÊT"
 activity.add_theme_color_override("font_color",Color("#92d7cd"))
 top.add_child(activity)
 headline.text="Canal Windows"
 headline.add_theme_font_size_override("font_size",23)
 stack.add_child(headline)
 detail.text="Les mises à jour sont préparées sans interrompre ta partie."
 detail.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 stack.add_child(detail)
 bar.custom_minimum_size.y=16
 bar.max_value=100
 bar.show_percentage=true
 bar.hide()
 stack.add_child(bar)
 trail.bbcode_enabled=false
 trail.scroll_following=true
 trail.custom_minimum_size.y=90
 trail.text="[ PRÊT ]  Aucun téléchargement en cours."
 stack.add_child(trail)
 var actions:=HBoxContainer.new()
 stack.add_child(actions)
 var ask:=Button.new()
 ask.text="Installer la mise à jour"
 ask.pressed.connect(request_update)
 actions.add_child(ask)
 var dismiss:=Button.new()
 dismiss.text="Fermer"
 dismiss.pressed.connect(box.hide)
 actions.add_child(dismiss)
 var recovery_notice:=OS.get_environment("VOLT_NATIVE_RECOVERY")
 if recovery_notice.is_empty():
  box.hide()
 else:
  headline.text="Version précédente ouverte"
  detail.text=recovery_notice
  activity.text="●  REPLI"
  trail.text="[ REPLI ]  Aucun téléchargement en cours."
 set_process(false)

func request_update()->void:
 if scanning:return
 if launcher.is_empty() or logdir.is_empty() or not FileAccess.file_exists(launcher):
  headline.text="Lanceur non relié"
  detail.text="Ce lancement ne vient pas de l’installateur Volt Dominion. Aucun téléchargement effectué."
  return
 token=Crypto.new().generate_random_bytes(16).hex_encode()
 if OS.create_process(launcher,["--update",token])<1:
  headline.text="Lanceur indisponible"
  detail.text="Impossible de lancer la vérification. Ta version reste active."
  return
 elapsed=0
 last_phase=""
 scanning=true
 trail.text=""
 bar.value=0
 bar.show()
 headline.text="Vérification du canal"
 detail.text="La mise à jour ne touchera pas à la partie ouverte."
 set_process(true)

func _process(dt:float)->void:
 elapsed+=dt
 if not scanning:return
 activity.text="●  EN COURS"
 activity.modulate.a=.62+.38*(.5+.5*sin(elapsed*6.0))
 if elapsed>245:
  activity.text="●  INTERROMPU"
  activity.modulate.a=1.0
  headline.text="La vérification a expiré"
  detail.text="Tu peux continuer avec la version actuelle."
  scanning=false
  set_process(false)
  return
 var path:=logdir.path_join("update-"+token+".ndjson")
 if not FileAccess.file_exists(path):return
 var f:=FileAccess.open(path,FileAccess.READ)
 if not f or f.get_length()>MAX_LOG:return
 var history:=PackedStringArray()
 var latest:Dictionary={}
 for row in f.get_as_text().split("\n",false):
  var o:Variant=JSON.parse_string(row)
  if o is Dictionary and o.get("phase") is String and o.get("message") is String:
   if o.phase!="download" or history.is_empty():history.append("[ "+str(o.phase).to_upper()+" ]  "+str(o.message))
   latest=o
 if latest.is_empty():return
 if last_phase!=latest.phase:
  last_phase=latest.phase
  headline.text={"check":"Vérification du canal","download":"Téléchargement","verify":"Vérification du paquet","stage":"Préparation au prochain lancement","ready":"Mise à jour prête","error":"Version actuelle conservée","current":"Tu es à jour"}.get(last_phase,"Mise à jour")
 trail.text="\n".join(history)
 detail.text=str(latest.message)
 var percent:Variant=latest.get("percent")
 if typeof(percent) in [TYPE_FLOAT,TYPE_INT]:bar.value=clampf(float(percent),0,100)
 if latest.get("terminal")==true:
  activity.text="●  INTERROMPU" if last_phase=="error" else "●  TERMINÉ"
  activity.modulate.a=1.0
  scanning=false
  set_process(false)
