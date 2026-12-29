#define TSF_IMPLEMENTATION
#include "tsf.h"
#include <stdio.h>
#include <stdlib.h>
/* input lines: sample_index type chan a b ; type 0 off 1 on 2 program 3 pan/100 ; sorted */
int main(int c,char**v){tsf*f=tsf_load_filename(v[1]);tsf_set_output(f,TSF_STEREO_INTERLEAVED,48000,0);
long N=atol(v[2]),pos=0,s;int t,ch,a,b;FILE*o=fopen(v[3],"wb");static float buf[2*48000];
while(scanf("%ld %d %d %d %d",&s,&t,&ch,&a,&b)==5){while(pos<s){long n=s-pos;if(n>48000)n=48000;tsf_render_float(f,buf,n,0);fwrite(buf,8,n,o);pos+=n;}
if(t==0)tsf_channel_note_off(f,ch,a);if(t==1)tsf_channel_note_on(f,ch,a,b/127.f);if(t==2)tsf_channel_set_presetnumber(f,ch,a,b);if(t==3)tsf_channel_set_pan(f,ch,a/100.f);}
while(pos<N){long n=N-pos;if(n>48000)n=48000;tsf_render_float(f,buf,n,0);fwrite(buf,8,n,o);pos+=n;}fclose(o);}
