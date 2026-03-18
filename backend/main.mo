import Map "mo:core/Map";
import Order "mo:core/Order";
import Iter "mo:core/Iter";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  include MixinStorage();

  type MasteringModel = {
    #default;
    #shwmjc;
    #customReference : Storage.ExternalBlob;
  };

  type AudioMetadata = {
    bpm : Nat;
    pitch : Text;
    chordKey : Text;
    lufs : Float;
    danceability : Float;
    duration : Float;
    filename : Text;
    model : MasteringModel;
    owner : Principal;
    file : Storage.ExternalBlob;
  };

  module AudioMetadata {
    public func compareByFilename(a : AudioMetadata, b : AudioMetadata) : Order.Order {
      a.filename.compare(b.filename);
    };
  };

  let audioFiles = Map.empty<Principal, AudioMetadata>();

  public shared ({ caller }) func storeAudioMetadata(
    file : Storage.ExternalBlob,
    filename : Text,
    bpm : Nat,
    pitch : Text,
    chordKey : Text,
    lufs : Float,
    danceability : Float,
    duration : Float,
    model : MasteringModel,
  ) : async () {
    if (audioFiles.containsKey(caller)) { Runtime.trap("This user has already uploaded a file") };
    let metadata : AudioMetadata = {
      file;
      filename;
      bpm;
      pitch;
      chordKey;
      lufs;
      danceability;
      duration;
      model;
      owner = caller;
    };
    audioFiles.add(caller, metadata);
  };

  public query ({ caller }) func getMyAudioMetadata() : async AudioMetadata {
    switch (audioFiles.get(caller)) {
      case (null) { Runtime.trap("No audio metadata found for this user") };
      case (?metadata) { metadata };
    };
  };

  public query func getAllAudioMetadata() : async [AudioMetadata] {
    audioFiles.values().toArray().sort(AudioMetadata.compareByFilename);
  };

  public shared ({ caller }) func deleteAudioMetadata() : async () {
    if (not audioFiles.containsKey(caller)) { Runtime.trap("No audio metadata found for this user") };
    audioFiles.remove(caller);
  };
};
