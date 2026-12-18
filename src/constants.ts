export const GAME_WIDTH = 420;
export const GAME_HEIGHT = 680;
export const GROUND_HEIGHT = 96;
export const PLAYABLE_HEIGHT = GAME_HEIGHT - GROUND_HEIGHT;

export const BIRD_X = 116;
export const BIRD_START_Y = PLAYABLE_HEIGHT * 0.45;
export const BIRD_WIDTH = 48;
export const BIRD_HEIGHT = 36;

export const GRAVITY = 1420;
export const FLAP_VELOCITY = -420;
export const MAX_FALL_SPEED = 660;

export const PIPE_BODY_WIDTH = 66;
export const PIPE_CAP_WIDTH = 76;
export const PIPE_CAP_HEIGHT = 28;
export const PIPE_TEXTURE_HEIGHT = 540;
export const PIPE_BASE_SPEED = 182;
export const PIPE_MAX_SPEED = 228;
export const PIPE_SPAWN_DISTANCE = 276;
export const PIPE_GAP_MIN = 146;
export const PIPE_GAP_MAX = 176;
export const PIPE_EDGE_MARGIN = 70;
export const PIPE_MAX_STEP_DELTA_Y = 185;

export const BEST_SCORE_STORAGE_KEY = 'flappy_phaser4_best_score';
export const MUTE_STORAGE_KEY = 'flappy_phaser4_muted';

export const TEX = {
  SKY: 'tex_sky',
  SUN: 'tex_sun',
  CLOUD_FAR: 'tex_cloud_far',
  CLOUD_NEAR: 'tex_cloud_near',
  CITY: 'tex_city',
  HILLS: 'tex_hills',
  BUSH: 'tex_bush',
  GROUND: 'tex_ground',
  BIRD_UP: 'tex_bird_up',
  BIRD_MID: 'tex_bird_mid',
  BIRD_DOWN: 'tex_bird_down',
  BIRD_HIT: 'tex_bird_hit',
  PIPE_TOP: 'tex_pipe_top',
  PIPE_BOTTOM: 'tex_pipe_bottom',
  PANEL: 'tex_panel',
  MEDAL_SLOT: 'tex_medal_slot',
  BTN_RESTART: 'tex_btn_restart',
  BTN_RESTART_HOVER: 'tex_btn_restart_hover',
  BTN_SOUND_ON: 'tex_btn_sound_on',
  BTN_SOUND_OFF: 'tex_btn_sound_off',
  KEYCAP_SPACE: 'tex_keycap_space',
  NEW_BADGE: 'tex_new_badge',
  FEATHER: 'tex_feather',
  SPARKLE: 'tex_sparkle',
  MEDAL_BRONZE: 'tex_medal_bronze',
  MEDAL_SILVER: 'tex_medal_silver',
  MEDAL_GOLD: 'tex_medal_gold',
  MEDAL_PLATINUM: 'tex_medal_platinum',
} as const;
