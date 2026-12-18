{
  config,
  lib,
  pkgs,
  ...
}: let
  cfg = config.services.deemix-webui;

  defaultUser = "deemix";
  defaultGroup = "deemix";
in {
  options.services.deemix-webui = {
    enable = lib.mkEnableOption "Enable deemix";

    package = lib.mkOption {
      type = lib.types.package;
      description = ''
        deemix package.
      '';
      default = pkgs.callPackage ./package.nix {
        src = ../.;
        nodejs = pkgs.nodejs_24;
        pnpm = pkgs.pnpm_11;
      };
    };

    musicPath = lib.mkOption {
      type = lib.types.str;
      description = ''
        Path to the directory into which deemix will download music. Directory must be
        writable by the `deemix-webui` user.
      '';
    };

    port = lib.mkOption {
      type = lib.types.port;
      description = ''
        Port where the WebUI will be served at.
      '';
      default = 6595;
    };

    address = lib.mkOption {
      type = lib.types.str;
      description = ''
        Address on which the WebUI will be served at.
      '';
      default = "0.0.0.0";
    };

    singleUser = lib.mkOption {
      type = lib.types.bool;
      description = ''
        TODO what in the hell does this do?
      '';
      default = true;
    };

    user = lib.mkOption {
      type = lib.types.str;
      default = defaultUser;
      description = ''
        Which user should deemix run under.
      '';
    };

    group = lib.mkOption {
      type = lib.types.str;
      default = defaultGroup;
      description = ''
        Which group should deemix run under.
      '';
    };
  };

  config = lib.mkIf cfg.enable {
    users.users.${defaultUser} = lib.mkIf (cfg.user == defaultUser) {
      isSystemUser = true;
      group = "deemix";
    };
    users.groups.${defaultGroup} = lib.mkIf (cfg.group == defaultGroup) {};

    systemd.services."deemix-webui" = {
      wantedBy = ["multi-user.target"];
      after = ["multi-user.target"];

      environment = {
        DEEMIX_DATA_DIR = "%S/deemix-webui";
        DEEMIX_MUSIC_DIR = cfg.musicPath;
        DEEMIX_SERVER_PORT = toString cfg.port;
        DEEMIX_SINGLE_USER = toString cfg.singleUser;
        DEEMIX_HOST = toString cfg.address;
      };

      serviceConfig = {
        ExecStart = lib.getExe' cfg.package "deemix-webui";
        StateDirectory = "deemix-webui";
        User = cfg.user;
        Group = cfg.group;
        Restart = "on-failure";
        RestartSec = "10s";
      };
    };
  };
}
