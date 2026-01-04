-- CloudMail Newsletter Platform Database Schema
-- Cloudflare D1 (SQLite)

-- Subscribers table
CREATE TABLE IF NOT EXISTS subscribers (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'unsubscribed', 'bounced', 'complained')),
    confirmation_token TEXT UNIQUE,
    confirmation_token_expires_at TEXT,
    confirmed_at TEXT,
    unsubscribed_at TEXT,
    custom_fields TEXT, -- JSON
    metadata TEXT, -- JSON (source, ip, user_agent, etc.)
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers(email);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON subscribers(status);
CREATE INDEX IF NOT EXISTS idx_subscribers_confirmation_token ON subscribers(confirmation_token);
CREATE INDEX IF NOT EXISTS idx_subscribers_created_at ON subscribers(created_at);

-- Lists table
CREATE TABLE IF NOT EXISTS lists (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    is_default INTEGER NOT NULL DEFAULT 0,
    is_public INTEGER NOT NULL DEFAULT 1,
    subscriber_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lists_is_default ON lists(is_default);
CREATE INDEX IF NOT EXISTS idx_lists_is_public ON lists(is_public);

-- Subscriber-List junction table
CREATE TABLE IF NOT EXISTS subscriber_lists (
    subscriber_id TEXT NOT NULL,
    list_id TEXT NOT NULL,
    subscribed_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (subscriber_id, list_id),
    FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
    FOREIGN KEY (list_id) REFERENCES lists(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subscriber_lists_subscriber_id ON subscriber_lists(subscriber_id);
CREATE INDEX IF NOT EXISTS idx_subscriber_lists_list_id ON subscriber_lists(list_id);

-- Campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    preview_text TEXT,
    content_html TEXT NOT NULL,
    content_text TEXT,
    content_json TEXT, -- JSON (for editor state)
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'failed')),
    list_ids TEXT NOT NULL, -- JSON array of list IDs
    scheduled_at TEXT,
    sent_at TEXT,
    total_recipients INTEGER NOT NULL DEFAULT 0,
    total_sent INTEGER NOT NULL DEFAULT 0,
    total_opened INTEGER NOT NULL DEFAULT 0,
    total_clicked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_scheduled_at ON campaigns(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON campaigns(created_at);

-- Sends table (individual email sends)
CREATE TABLE IF NOT EXISTS sends (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    subscriber_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'bounced', 'complained', 'failed')),
    sent_at TEXT,
    delivered_at TEXT,
    opened_at TEXT,
    clicked_at TEXT,
    bounced_at TEXT,
    error_message TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
    UNIQUE(campaign_id, subscriber_id)
);

CREATE INDEX IF NOT EXISTS idx_sends_campaign_id ON sends(campaign_id);
CREATE INDEX IF NOT EXISTS idx_sends_subscriber_id ON sends(subscriber_id);
CREATE INDEX IF NOT EXISTS idx_sends_status ON sends(status);

-- Clicks table (link click tracking)
CREATE TABLE IF NOT EXISTS clicks (
    id TEXT PRIMARY KEY,
    send_id TEXT NOT NULL,
    url TEXT NOT NULL,
    clicked_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (send_id) REFERENCES sends(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_clicks_send_id ON clicks(send_id);
CREATE INDEX IF NOT EXISTS idx_clicks_url ON clicks(url);

-- Users table (admin users)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'editor', 'viewer')),
    last_login_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Auth tokens table (sessions, magic links, API keys)
CREATE TABLE IF NOT EXISTS auth_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK (type IN ('session', 'api_key', 'magic_link')),
    name TEXT, -- For API keys
    key_prefix TEXT, -- For API keys (first 8 chars for identification)
    expires_at TEXT,
    last_used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_token_hash ON auth_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_user_id ON auth_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_type ON auth_tokens(type);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_key_prefix ON auth_tokens(key_prefix);

-- Settings table (key-value store for app settings)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Triggers to update subscriber_count on lists
CREATE TRIGGER IF NOT EXISTS trg_subscriber_lists_insert
AFTER INSERT ON subscriber_lists
BEGIN
    UPDATE lists SET subscriber_count = subscriber_count + 1, updated_at = datetime('now')
    WHERE id = NEW.list_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_subscriber_lists_delete
AFTER DELETE ON subscriber_lists
BEGIN
    UPDATE lists SET subscriber_count = subscriber_count - 1, updated_at = datetime('now')
    WHERE id = OLD.list_id;
END;

-- Triggers to update campaign stats
CREATE TRIGGER IF NOT EXISTS trg_sends_opened
AFTER UPDATE OF opened_at ON sends
WHEN NEW.opened_at IS NOT NULL AND OLD.opened_at IS NULL
BEGIN
    UPDATE campaigns SET total_opened = total_opened + 1, updated_at = datetime('now')
    WHERE id = NEW.campaign_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_sends_clicked
AFTER UPDATE OF clicked_at ON sends
WHEN NEW.clicked_at IS NOT NULL AND OLD.clicked_at IS NULL
BEGIN
    UPDATE campaigns SET total_clicked = total_clicked + 1, updated_at = datetime('now')
    WHERE id = NEW.campaign_id;
END;

-- Insert default list
INSERT OR IGNORE INTO lists (id, name, description, is_default, is_public) 
VALUES ('default', 'Default List', 'Default subscriber list', 1, 1);
