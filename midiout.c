// Crée un port MIDI virtuel « SEB-CLINDOEIL » (source) visible dans Live, GarageBand, Max…
// Lit sur l'entrée standard des lignes « statut data1 data2 » (entiers) et les envoie en MIDI.
#include <CoreMIDI/CoreMIDI.h>
#include <stdio.h>

int main(void) {
  MIDIClientRef client; MIDIEndpointRef src;
  if (MIDIClientCreate(CFSTR("SEB-CLINDOEIL"), NULL, NULL, &client)) return 1;
  if (MIDISourceCreate(client, CFSTR("SEB-CLINDOEIL"), &src)) return 2;
  setvbuf(stdout, NULL, _IONBF, 0);
  puts("pret");
  int s, a, b;
  while (scanf("%d %d %d", &s, &a, &b) == 3) {
    Byte buf[64];
    MIDIPacketList *pl = (MIDIPacketList *)buf;
    MIDIPacket *p = MIDIPacketListInit(pl);
    Byte d[3] = { (Byte)s, (Byte)a, (Byte)b };
    MIDIPacketListAdd(pl, sizeof buf, p, 0, 3, d);
    MIDIReceived(src, pl);
  }
  return 0;
}
