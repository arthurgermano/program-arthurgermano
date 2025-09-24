/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/blog_dapp.json`.
 */
export type BlogDapp = {
  "address": "7dgo9LvkUxu7mdP7FLmWYQzoWVQpLwvAXLjrLFjujAe9",
  "metadata": {
    "name": "blogDapp",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "createPost",
      "discriminator": [
        123,
        92,
        184,
        29,
        231,
        24,
        15,
        202
      ],
      "accounts": [
        {
          "name": "state",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "post",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  115,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "state.post_count",
                "account": "blogState"
              }
            ]
          }
        },
        {
          "name": "author",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "title",
          "type": "string"
        },
        {
          "name": "content",
          "type": "string"
        }
      ]
    },
    {
      "name": "initialize",
      "discriminator": [
        175,
        175,
        109,
        31,
        13,
        152,
        155,
        237
      ],
      "accounts": [
        {
          "name": "state",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  97,
                  116,
                  101
                ]
              }
            ]
          }
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "tipPost",
      "discriminator": [
        23,
        199,
        181,
        108,
        91,
        128,
        240,
        112
      ],
      "accounts": [
        {
          "name": "post",
          "writable": true
        },
        {
          "name": "author",
          "writable": true
        },
        {
          "name": "tipper",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "updatePost",
      "discriminator": [
        151,
        128,
        207,
        107,
        169,
        246,
        241,
        107
      ],
      "accounts": [
        {
          "name": "post",
          "writable": true
        },
        {
          "name": "author",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "title",
          "type": "string"
        },
        {
          "name": "content",
          "type": "string"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "blogState",
      "discriminator": [
        244,
        86,
        195,
        29,
        196,
        144,
        214,
        46
      ]
    },
    {
      "name": "postAccount",
      "discriminator": [
        85,
        236,
        139,
        84,
        240,
        243,
        196,
        23
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "titleTooLong",
      "msg": "O título não pode ter mais de 50 caracteres."
    },
    {
      "code": 6001,
      "name": "contentTooLong",
      "msg": "O conteúdo não pode ter mais de 280 caracteres."
    }
  ],
  "types": [
    {
      "name": "blogState",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "postCount",
            "type": "u64"
          },
          {
            "name": "authority",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "postAccount",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "author",
            "type": "pubkey"
          },
          {
            "name": "timestamp",
            "type": "i64"
          },
          {
            "name": "title",
            "type": {
              "array": [
                "u8",
                50
              ]
            }
          },
          {
            "name": "content",
            "type": {
              "array": [
                "u8",
                280
              ]
            }
          },
          {
            "name": "tipAmount",
            "type": "u64"
          }
        ]
      }
    }
  ]
};
