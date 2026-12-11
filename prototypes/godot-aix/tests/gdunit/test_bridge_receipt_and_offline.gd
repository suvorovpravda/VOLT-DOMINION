extends GdUnitTestSuite
const Pilot = preload("res://bridge/pilot_client.gd")
const Balance = preload("res://sector_balance.gd")

func test_un_recu_etranger_ne_libere_pas_la_commande() -> void:
 var client = auto_free(Pilot.new())
 add_child(client)
 client.pending = {"id":"demande-fixe"}
 var other = JSON.stringify({"id":"autre","accepted":true,"seq":4,"tick":12}).to_utf8_buffer()
 client.on_response(HTTPRequest.RESULT_SUCCESS,200,PackedStringArray(),other)
 assert_str(client.pending.id).is_equal("demande-fixe")
 assert_int(client.confirmed_seq).is_equal(0)
 var valid = JSON.stringify({"id":"demande-fixe","accepted":true,"seq":4,"tick":12}).to_utf8_buffer()
 client.on_response(HTTPRequest.RESULT_SUCCESS,200,PackedStringArray(),valid)
 assert_bool(client.pending.is_empty()).is_true()
 assert_int(client.confirmed_seq).is_equal(4)

func test_coupure_reseau_n_est_pas_un_vrai_zero() -> void:
 var banner = auto_free(Balance.new())
 add_child(banner)
 var data = {"generationMW":0.0,"demandMW":0.0,"exportMW":0.0,"importMW":0.0,"shortageMW":0.0}
 banner.refresh(true,true,false,data,10)
 assert_bool(banner.values[0].text.contains("0")).is_true()
 banner.refresh(true,false,false,data,10)
 assert_str(banner.values[0].text).is_equal("—")

func test_un_etat_ancien_ne_remplace_pas_le_plus_recent() -> void:
 var state = preload("res://bridge/telemetry_state.gd").new()
 var latest = {"v":1,"kind":"snapshot","run":"banc","seq":5,"tick":20,
  "nodes":{"gas":{"sourceId":2,"assetType":"gas","xM":0.0,"zM":0.0,"yawDeg":0.0,"mw":5.0,"state":"on"}},
  "unmodeled":["battery","grid","liaison-batterie","liaison-solaire","solar"]}
 assert_bool(state.accept(latest)).is_true()
 var old = latest.duplicate(true)
 old.seq = 4
 old.tick = 19
 old.nodes.gas.mw = 0.0
 assert_bool(state.accept(old)).is_false()
 assert_int(state.seq).is_equal(5)
 assert_int(state.tick).is_equal(20)
 assert_float(state.record("gas").mw).is_equal(5.0)
