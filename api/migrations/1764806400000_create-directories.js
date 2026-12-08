exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE organizations (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name varchar(255) NOT NULL CHECK (btrim(name) <> ''),
      comment text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      deleted_at timestamptz
    );

    CREATE TABLE departments (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      organization_id integer NOT NULL REFERENCES organizations (id),
      name varchar(255) NOT NULL CHECK (btrim(name) <> ''),
      parent_id integer,
      comment text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      deleted_at timestamptz,
      UNIQUE (organization_id, id),
      FOREIGN KEY (organization_id, parent_id) REFERENCES departments (organization_id, id),
      CHECK (parent_id <> id)
    );

    CREATE INDEX departments_parent_idx ON departments (organization_id, parent_id);

    CREATE TABLE positions (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name varchar(255) NOT NULL CHECK (btrim(name) <> ''),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      deleted_at timestamptz
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql('DROP TABLE positions, departments, organizations');
};
