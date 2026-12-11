shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_opaque;

uniform vec4 trace_color : source_color = vec4(.98,.73,.35,1.);
uniform float width_px : hint_range(1.0,8.0) = 2.5;

void vertex() {
	mat4 mvp = PROJECTION_MATRIX * MODELVIEW_MATRIX;
	vec4 a = mvp * vec4(VERTEX, 1.0);
	vec4 b = mvp * vec4(VERTEX + NORMAL, 1.0);
	vec2 viewport_px = max(VIEWPORT_SIZE, vec2(1.0));
	vec2 tangent_px = (b.xy / max(b.w, 0.0001) - a.xy / max(a.w, 0.0001)) * viewport_px;
	float extent = length(tangent_px);
	vec2 t = extent > 0.0001 ? tangent_px / extent : vec2(1.0, 0.0);
	vec2 normal_px = vec2(-t.y, t.x);
	a.xy += normal_px * (width_px / viewport_px) * UV.y * a.w;
	POSITION = a;
}

void fragment() {
	ALBEDO = trace_color.rgb;
}
