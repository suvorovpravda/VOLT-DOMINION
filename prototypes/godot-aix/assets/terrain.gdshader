shader_type spatial;
render_mode cull_disabled;

uniform bool freeze_water = false;
uniform sampler2D orthophoto : source_color, filter_linear_mipmap, repeat_disable;
varying float above_sea;
varying float slope;
varying vec2 ground_km;

void vertex() {
	above_sea = VERTEX.y;
	slope = 1.0 - clamp(NORMAL.y, 0.0, 1.0);
	ground_km = VERTEX.xz;
}

void fragment() {
	float clock = freeze_water ? 0.0 : TIME;
	vec3 aerial = texture(orthophoto, UV).rgb;
	float water_class = smoothstep(0.035, 0.13, aerial.b - aerial.r) * (1.0 - smoothstep(0.02, 0.12, above_sea));
	vec3 limestone = vec3(0.48, 0.41, 0.30);
	float exposed_rock = smoothstep(0.16, 0.62, slope) * 0.17;
	vec3 land = mix(aerial * 1.17, limestone, exposed_rock);
	float fine = sin(dot(ground_km, vec2(0.9, 1.2)) - clock * 0.65) * sin(dot(ground_km, vec2(0.37, -0.52)) + clock * 0.53);
	vec3 water = mix(aerial, vec3(0.025, 0.11, 0.17), 0.34) + vec3(0.006, 0.015, 0.020) * fine;
	ALBEDO = mix(land, water, water_class);
	ROUGHNESS = mix(0.94, 0.40, water_class);
	SPECULAR = mix(0.16, 0.31, water_class);
}
